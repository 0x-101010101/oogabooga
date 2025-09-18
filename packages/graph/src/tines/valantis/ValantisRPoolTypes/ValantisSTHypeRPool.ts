import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { RPool } from '../../RPool'
import { ValantisError } from '../error'
import type { ValantisSTHypeState } from '../types'

export class ValantisSTHypeRPool extends RPool {
  readonly cfg: ValantisSTHypeState

  readonly ONE_ETHER = 10n ** 18n
  readonly MAX_SWAP_FEE_IN_BIPS = 10_000n
  readonly numStepsToken0FeeCurve: bigint

  constructor(cfg: ValantisSTHypeState) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      routeGasEstimates.VALANTIS_BUY,
      routeGasEstimates.VALANTIS_SELL,
    )
    this.cfg = cfg
    this.numStepsToken0FeeCurve = BigInt(cfg.feeStepsBitwise.length)
  }

  private convertToToken1(amountToken0: bigint): bigint {
    return amountToken0
  }

  private feeBipsEffective(amountIn: bigint, direction: boolean): bigint {
    if (!direction) return 0n

    const BIPS = this.MAX_SWAP_FEE_IN_BIPS
    const cfg = this.cfg

    const minT1 = cfg.minThresholdToken1
    const maxT1 = cfg.maxThresholdToken1
    if (minT1 === 0n) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisSTHype.feeBipsEffectiveKHype fee: minThresholdToken1 is zero',
      )
    }
    if (maxT1 === 0n) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisSTHype.feeBipsEffectiveKHype fee: maxThresholdToken1 is zero',
      )
    }
    if (maxT1 <= minT1) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisSTHype.feeBipsEffectiveKHype KHype fee: invalid thresholds',
      )
    }

    const reserve1Total = this.reserve1 + cfg.amountToken1LendingPool
    const expectedToken1Out = this.convertToToken1(amountIn)

    const amount1AfterSwap =
      reserve1Total > expectedToken1Out ? reserve1Total - expectedToken1Out : 0n

    let feeBipsBase: bigint
    const steps = cfg.feeStepsBitwise
    const stepsN = BigInt(steps.length)

    if (amount1AfterSwap > maxT1) {
      if (steps.length === 0) {
        throw new ValantisError(this.uniqueID(), 'feeStepsBitwise empty')
      }
      feeBipsBase = BigInt(steps[0]!)
    } else {
      const num = (maxT1 - amount1AfterSwap) * stepsN
      const den = maxT1 - minT1
      const tick = den === 0n ? 0n : num / den
      if (tick >= stepsN) {
        feeBipsBase = BigInt(steps[Number(stepsN - 1n)]!)
      } else {
        feeBipsBase = BigInt(steps[Number(tick)]!)
      }
    }

    if (feeBipsBase >= BIPS) {
      throw new ValantisError(this.uniqueID(), 'fee base >= 100%')
    }
    return (BIPS * feeBipsBase) / (BIPS - feeBipsBase)
  }

  private amountAfterFee(amountIn: bigint, direction: boolean): bigint {
    const BIPS = this.MAX_SWAP_FEE_IN_BIPS
    const feeEff = this.feeBipsEffective(amountIn, direction)
    return (amountIn * BIPS) / (BIPS + feeEff)
  }

  private inputForExactOut(amountOut: bigint, direction: boolean): bigint {
    if (!direction) return amountOut // no fee on token1->token0

    const BIPS = this.MAX_SWAP_FEE_IN_BIPS
    let guess = amountOut
    for (let i = 0; i < 2; i++) {
      const feeEff = this.feeBipsEffective(guess, true)
      const need = (amountOut * (BIPS + feeEff) + (BIPS - 1n)) / BIPS
      if (need === guess) return need
      guess = need
    }
    return guess
  }

  calcOutByIn(amountInNum: number, direction: boolean) {
    const amountIn = BigInt(Math.floor(amountInNum))

    if (direction) {
      const net = this.amountAfterFee(amountIn, true)

      if (net > this.reserve1)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Insufficient reserves to swap',
        )

      return { out: Number(net), gasSpent: this.swapGasCostBuy }
    } else {
      if (amountInNum > this.reserve0)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Insufficient reserves to swap',
        )
      return {
        out: Math.floor(amountInNum),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  calcInByOut(amountOutNum: number, direction: boolean) {
    const amountOut = BigInt(Math.floor(amountOutNum))
    if (direction) {
      const net = this.amountAfterFee(amountOut, true)
      const need = this.inputForExactOut(net, true)

      if (amountOut > this.reserve1)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Insufficient reserves to swap',
        )

      return { inp: Number(need), gasSpent: this.swapGasCostBuy }
    } else {
      if (amountOut > this.reserve0)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Insufficient reserves to swap',
        )
      return {
        inp: Math.floor(amountOutNum),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const unit = this.ONE_ETHER
    const out = this.convertToToken1(unit)

    if (out === 0n) return 0

    const q = out / unit
    const rem = out % unit
    const r = Number(q) + Number(rem) / 1e18

    if (r === 0) return 0
    return direction ? r : 1 / r
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }

  override uniqueID(): string {
    return `valantis-sthype-${this.address}`
  }
}
