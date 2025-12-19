import type { Address } from 'viem'
import type { LiquidCoreChainId } from '../../config/liquidCore.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
import { RPool } from '../RPool.js'
import { PoolType, type RToken } from '../types'

export type LiquidCoreQuote = {
  amountIn: bigint
  amountOut: bigint
}

export class LiquidCoreRPool extends RPool {
  chainId: LiquidCoreChainId
  quotes: LiquidCoreQuote[]

  constructor(
    chainId: LiquidCoreChainId,
    address: Address,
    token0: RToken,
    token1: RToken,
    quotes: LiquidCoreQuote[],
  ) {
    super(
      address,
      token0,
      token1,
      0.003, // TODO: Default fee, can be adjusted if needed
      0n, // Reserves not used for quote-based pools
      0n,
      undefined,
      routeGasEstimates.LIQUID_CORE_SWAP,
      routeGasEstimates.LIQUID_CORE_SWAP,
    )
    this.chainId = chainId
    this.quotes = quotes
  }

  override updateReserves(_res0: bigint, _res1: bigint) {
    // Reserves not used for quote-based pools
  }

  override poolType(): PoolType {
    return PoolType.LiquidCore
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }

  // Linear interpolation/extrapolation from quotes
  private interpolateAmountOut(amountIn: number): number {
    if (this.quotes.length === 0) {
      throw new LowLiquidityError(this.uniqueID(), 'NO_QUOTES_AVAILABLE')
    }

    // Parse quotes to numbers
    const parsedQuotes = this.quotes.map((q) => ({
      in: Number.parseFloat(q.amountIn.toString()),
      out: Number.parseFloat(q.amountOut.toString()),
    }))

    // Sort by amountIn
    parsedQuotes.sort((a, b) => a.in - b.in)

    // If amount is below the smallest quote, extrapolate backwards
    if (amountIn <= parsedQuotes[0].in) {
      if (parsedQuotes.length === 1) {
        // Single quote - use proportional scaling
        return (amountIn / parsedQuotes[0].in) * parsedQuotes[0].out
      }
      // Extrapolate using first two points
      const slope =
        (parsedQuotes[1].out - parsedQuotes[0].out) /
        (parsedQuotes[1].in - parsedQuotes[0].in)
      return parsedQuotes[0].out + slope * (amountIn - parsedQuotes[0].in)
    }

    // If amount is above the largest quote, extrapolate forwards
    if (amountIn >= parsedQuotes[parsedQuotes.length - 1].in) {
      if (parsedQuotes.length === 1) {
        // Single quote - use proportional scaling
        return (amountIn / parsedQuotes[0].in) * parsedQuotes[0].out
      }
      // Extrapolate using last two points
      const last = parsedQuotes.length - 1
      const slope =
        (parsedQuotes[last].out - parsedQuotes[last - 1].out) /
        (parsedQuotes[last].in - parsedQuotes[last - 1].in)
      return parsedQuotes[last].out + slope * (amountIn - parsedQuotes[last].in)
    }

    // Interpolate between two points
    for (let i = 0; i < parsedQuotes.length - 1; i++) {
      if (
        amountIn >= parsedQuotes[i].in &&
        amountIn <= parsedQuotes[i + 1].in
      ) {
        const slope =
          (parsedQuotes[i + 1].out - parsedQuotes[i].out) /
          (parsedQuotes[i + 1].in - parsedQuotes[i].in)
        return parsedQuotes[i].out + slope * (amountIn - parsedQuotes[i].in)
      }
    }

    // Fallback (shouldn't reach here)
    return parsedQuotes[parsedQuotes.length - 1].out
  }

  // Reverse interpolation to find amountIn for a given amountOut
  private interpolateAmountIn(amountOut: number): number {
    if (this.quotes.length === 0) {
      throw new LowLiquidityError(this.uniqueID(), 'NO_QUOTES_AVAILABLE')
    }

    // Parse quotes to numbers
    const parsedQuotes = this.quotes.map((q) => ({
      in: Number.parseFloat(q.amountIn.toString()),
      out: Number.parseFloat(q.amountOut.toString()),
    }))

    // Sort by amountOut
    parsedQuotes.sort((a, b) => a.out - b.out)

    // If amount is below the smallest quote, extrapolate backwards
    if (amountOut <= parsedQuotes[0].out) {
      if (parsedQuotes.length === 1) {
        // Single quote - use proportional scaling
        return (amountOut / parsedQuotes[0].out) * parsedQuotes[0].in
      }
      // Extrapolate using first two points
      const slope =
        (parsedQuotes[1].in - parsedQuotes[0].in) /
        (parsedQuotes[1].out - parsedQuotes[0].out)
      return parsedQuotes[0].in + slope * (amountOut - parsedQuotes[0].out)
    }

    // If amount is above the largest quote, extrapolate forwards
    if (amountOut >= parsedQuotes[parsedQuotes.length - 1].out) {
      if (parsedQuotes.length === 1) {
        // Single quote - use proportional scaling
        return (amountOut / parsedQuotes[0].out) * parsedQuotes[0].in
      }
      // Extrapolate using last two points
      const last = parsedQuotes.length - 1
      const slope =
        (parsedQuotes[last].in - parsedQuotes[last - 1].in) /
        (parsedQuotes[last].out - parsedQuotes[last - 1].out)
      return (
        parsedQuotes[last].in + slope * (amountOut - parsedQuotes[last].out)
      )
    }

    // Interpolate between two points
    for (let i = 0; i < parsedQuotes.length - 1; i++) {
      if (
        amountOut >= parsedQuotes[i].out &&
        amountOut <= parsedQuotes[i + 1].out
      ) {
        const slope =
          (parsedQuotes[i + 1].in - parsedQuotes[i].in) /
          (parsedQuotes[i + 1].out - parsedQuotes[i].out)
        return parsedQuotes[i].in + slope * (amountOut - parsedQuotes[i].out)
      }
    }

    // Fallback (shouldn't reach here)
    return parsedQuotes[parsedQuotes.length - 1].in
  }

  calcOutByIn(_amountIn: number, _direction: boolean) {
    if (_amountIn <= 0) {
      return {
        out: 0,
        gasSpent: this.swapGasCostBuy,
      }
    }

    if (this.quotes.length === 0) {
      throw new LowLiquidityError(this.uniqueID(), 'NO_QUOTES_AVAILABLE')
    }

    try {
      const amountOut = this.interpolateAmountOut(_amountIn)
      return {
        out: amountOut,
        gasSpent: this.swapGasCostBuy,
      }
    } catch (e) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `CALCULATION_ERROR: ${e instanceof Error ? e.message : String(e)}`,
      )
    }
  }

  calcInByOut(_amountOut: number, _direction: boolean) {
    if (_amountOut < 1) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: this.swapGasCostSell,
      }
    }

    if (this.quotes.length === 0) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: this.swapGasCostSell,
      }
    }

    try {
      const amountIn = this.interpolateAmountIn(_amountOut)
      return {
        inp: amountIn,
        gasSpent: this.swapGasCostSell,
      }
    } catch (e) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `CALCULATION_ERROR: ${e instanceof Error ? e.message : String(e)}`,
      )
    }
  }

  calcCurrentPriceWithoutFee(_direction: boolean): number {
    if (this.quotes.length === 0) {
      return 0
    }

    // Use the first quote to estimate price
    const firstQuote = this.quotes[0]
    if (firstQuote.amountIn === 0n) return 0

    return Number(firstQuote.amountOut / firstQuote.amountIn)
  }

  getLiquidity() {
    if (this.quotes.length === 0) {
      return 0
    }

    // Estimate liquidity from quotes
    const lastQuote = this.quotes[this.quotes.length - 1]
    const amountIn = Number.parseFloat(lastQuote.amountIn.toString())
    const amountOut = Number.parseFloat(lastQuote.amountOut.toString())

    return Math.sqrt(amountIn * amountOut)
  }
}
