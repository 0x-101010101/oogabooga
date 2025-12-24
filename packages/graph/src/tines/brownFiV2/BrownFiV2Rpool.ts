import type { Address, Hex } from 'viem'
import type { BrownFiV2ChainId } from '../../config/brownFiV2.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
import { RPool } from '../RPool.js'
import { PoolType, type RToken } from '../types'

const FEE_DECIMALS = 1e8

export class BrownFiV2RPool extends RPool {
  private readonly Q64 = 1n << 64n
  private readonly PRECISION = 100000000n // 10^8
  private readonly DECIMALS = 18n

  kappa: bigint
  updateFeeData: Hex
  router: Address
  chainId: BrownFiV2ChainId
  price0: bigint
  price1: bigint
  lambda: bigint
  rawFee: bigint
  constructor(
    chainId: BrownFiV2ChainId,
    router: Address,
    address: Address,
    token0: RToken,
    token1: RToken,
    price0: bigint,
    price1: bigint,
    reserve0: bigint,
    reserve1: bigint,
    kappa: bigint,
    lambda: bigint,
    fee: number,
    updateFeeData: Hex,
  ) {
    super(
      address,
      token0,
      token1,
      fee / FEE_DECIMALS,
      reserve0,
      reserve1,
      undefined,
      routeGasEstimates.BROWNFI_V2_SWAP,
      routeGasEstimates.BROWNFI_V2_SWAP,
    )
    this.chainId = chainId
    this.router = router
    this.updateFeeData = updateFeeData
    this.price0 = price0
    this.price1 = price1
    this.lambda = lambda
    this.kappa = kappa
    this.rawFee = BigInt(fee)
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve1 = res1
  }

  addReserves(res0: bigint, res1: bigint): boolean {
    const updatedRes0 = this.reserve0 + res0
    const updatedRes1 = this.reserve1 + res1
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  override poolType(): PoolType {
    return PoolType.BrownFiV2
  }

  // Helper function to mimic FullMath.mulDiv with bigint
  private mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('mulDiv: Division by zero')
    }
    return (a * b) / denominator
  }

  // Helper function to calculate square root
  private sqrt(value: bigint): bigint {
    if (value === 0n) return 0n
    let x = value
    let y = (value + 1n) / 2n
    while (y < x) {
      x = y
      y = (value / x + x) / 2n
    }
    return x
  }

  // Helper function to convert raw amount to default decimals amount
  private parseRawToDefaultDecimals(
    tokenDecimals: number,
    amount: bigint,
  ): bigint {
    const tokenDecimalsBig = BigInt(tokenDecimals)
    return tokenDecimalsBig > this.DECIMALS
      ? amount / 10n ** (tokenDecimalsBig - this.DECIMALS)
      : amount * 10n ** (this.DECIMALS - tokenDecimalsBig)
  }

  // Helper function to convert default decimals amount to raw amount
  private parseDefaultDecimalsToRaw(
    tokenDecimals: number,
    amount: bigint,
  ): bigint {
    const tokenDecimalsBig = BigInt(tokenDecimals)
    return tokenDecimalsBig > this.DECIMALS
      ? amount * 10n ** (tokenDecimalsBig - this.DECIMALS)
      : amount / 10n ** (this.DECIMALS - tokenDecimalsBig)
  }

  // Helper function to get skewness-adjusted prices
  private getSkewnessPrice(
    priceA: bigint,
    priceB: bigint,
    reserveA: bigint,
    reserveB: bigint,
    lambda: bigint,
  ): [bigint, bigint] {
    if (lambda === 0n) {
      return [priceA, priceB]
    }

    const reserveAPrice = reserveA * priceA
    const reserveBPrice = reserveB * priceB

    const reservePriceDiff =
      reserveAPrice >= reserveBPrice
        ? reserveAPrice - reserveBPrice
        : reserveBPrice - reserveAPrice
    const reservePriceSum = reserveAPrice + reserveBPrice
    const s = this.mulDiv(reservePriceDiff, lambda, reservePriceSum)

    const q64PlusS = this.Q64 + s
    const q64MinusS = this.Q64 - s

    return reserveAPrice >= reserveBPrice
      ? [
          this.mulDiv(priceA, q64MinusS, this.Q64),
          this.mulDiv(priceB, q64PlusS, this.Q64),
        ]
      : [
          this.mulDiv(priceA, q64PlusS, this.Q64),
          this.mulDiv(priceB, q64MinusS, this.Q64),
        ]
  }

  // Helper function to compute left numerator for complex formula
  private computeLeftNumerator(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
  ): bigint {
    return priceOut * reserveOut + priceIn * amountIn
  }

  // Helper function to compute left sqrt term for complex formula
  private computeLeftSqrt(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
  ): bigint {
    const temp =
      this.mulDiv(amountIn, priceIn, this.Q64) >
      this.mulDiv(reserveOut, priceOut, this.Q64)
        ? this.mulDiv(amountIn, priceIn, this.Q64) -
          this.mulDiv(reserveOut, priceOut, this.Q64)
        : this.mulDiv(reserveOut, priceOut, this.Q64) -
          this.mulDiv(amountIn, priceIn, this.Q64)
    return temp * temp
  }

  // Helper function to compute right sqrt term for complex formula
  private computeRightSqrt(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
    k: bigint,
  ): bigint {
    return (
      this.mulDiv(priceIn * priceOut, k, this.Q64 * this.Q64) *
      this.mulDiv(reserveOut * amountIn, 2n, this.Q64)
    )
  }

  calcOutByIn(amountIn: number, direction: boolean) {
    if (amountIn <= 0)
      return {
        out: 0,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }

    const [_reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const [tokenInDecimals, tokenOutDecimals] = direction
      ? [this.token0.decimals, this.token1.decimals]
      : [this.token1.decimals, this.token0.decimals]

    let amountInBigInt = BigInt(Math.floor(amountIn))

    // Parse raw amounts to default decimals (18)
    const parsedAmountIn = this.parseRawToDefaultDecimals(
      tokenInDecimals,
      amountInBigInt,
    )
    const parsedReserveOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      reserveOut,
    )
    // Get prices with skewness adjustment
    const [adjustedPrice0, adjustedPrice1] = this.getSkewnessPrice(
      this.price0,
      this.price1,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    const [priceIn, priceOut] = direction
      ? [adjustedPrice0, adjustedPrice1]
      : [adjustedPrice1, adjustedPrice0]

    // Apply fee to amount in
    amountInBigInt = this.mulDiv(
      parsedAmountIn,
      this.PRECISION,
      this.PRECISION + this.rawFee,
    )

    let amountOut: bigint

    if (this.kappa === 2n * this.Q64) {
      // Constant product formula
      amountOut = this.mulDiv(
        parsedReserveOut * amountInBigInt,
        priceIn,
        priceOut * parsedReserveOut + amountInBigInt * priceIn,
      )
    } else {
      // Complex formula using square root
      const leftNumerator = this.computeLeftNumerator(
        amountInBigInt,
        priceIn,
        priceOut,
        parsedReserveOut,
      )
      const leftSqrt = this.computeLeftSqrt(
        amountInBigInt,
        priceIn,
        priceOut,
        parsedReserveOut,
      )
      const rightSqrt = this.computeRightSqrt(
        amountInBigInt,
        priceIn,
        priceOut,
        parsedReserveOut,
        this.kappa,
      )
      const denominator = this.mulDiv(
        priceOut,
        2n * this.Q64 - this.kappa,
        this.Q64,
      )

      const sqrtTerm = this.sqrt(leftSqrt + rightSqrt)
      amountOut = (leftNumerator - this.Q64 * sqrtTerm) / denominator
    }

    // Convert amountOut from 18 decimals back to raw token decimals
    amountOut = this.parseDefaultDecimalsToRaw(tokenOutDecimals, amountOut)

    // Check max 80% of reserve constraint (same as calcInByOut)
    // The AMM formula asymptotically approaches but never exceeds reserve,
    // so we need to check if output would drain too much liquidity
    if (amountOut * 10n >= reserveOut * 8n)
      throw new LowLiquidityError(this.uniqueID(), 'INSUFFICIENT_LIQUIDITY')

    // Parse default decimals back to raw
    return {
      out: Number(amountOut),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(_amountOut: number, direction: boolean) {
    // Using 1 due to potential rounding
    if (_amountOut < 1)
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }

    const amountOut = BigInt(Math.floor(_amountOut))

    // Extract reserves and parameters from pool state
    const [_reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const [tokenInDecimals, tokenOutDecimals] = direction
      ? [this.token0.decimals, this.token1.decimals]
      : [this.token1.decimals, this.token0.decimals]

    if (reserveOut <= 0n) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    // Check max 80% of reserve constraint
    if (amountOut * 10n >= reserveOut * 8n) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    // Parse to default decimals
    const parsedAmountOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      amountOut,
    )
    const parsedReserveOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      reserveOut,
    )

    // Get prices with skewness adjustment
    const [priceIn, priceOut] = this.getSkewnessPrice(
      direction ? this.price0 : this.price1,
      direction ? this.price1 : this.price0,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    // Calculate price impact: R = (K * dx) / (x - dx)
    const priceImpact = this.mulDiv(
      this.kappa * this.Q64,
      parsedAmountOut,
      this.Q64 * (parsedReserveOut - parsedAmountOut),
    )

    // Calculate amount in based on price impact
    let amountIn = this.mulDiv(
      parsedAmountOut,
      this.mulDiv(priceOut, priceImpact + this.Q64 * 2n, priceIn),
      this.Q64 * 2n,
    )

    // Apply fee
    amountIn = this.mulDiv(
      amountIn,
      this.PRECISION + this.rawFee,
      this.PRECISION,
    )

    // Parse default decimals to raw
    return {
      inp: Number(this.parseDefaultDecimalsToRaw(tokenInDecimals, amountIn)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const [adjustedPrice0, adjustedPrice1] = this.getSkewnessPrice(
      this.price0,
      this.price1,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    const adjustedPrice0Num = Number(
      this.parseRawToDefaultDecimals(this.token0.decimals, adjustedPrice0),
    )
    const adjustedPrice1Num = Number(
      this.parseRawToDefaultDecimals(this.token1.decimals, adjustedPrice1),
    )

    const price = direction
      ? adjustedPrice0Num / adjustedPrice1Num
      : adjustedPrice1Num / adjustedPrice0Num

    return price
  }

  getLiquidity() {
    return Math.sqrt(Number(this.reserve0) * Number(this.reserve1))
  }
}
