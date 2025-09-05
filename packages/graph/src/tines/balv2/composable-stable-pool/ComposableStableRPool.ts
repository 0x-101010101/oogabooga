import { PoolType, type RToken } from '../../types'
import { BalV2RPool } from '../BalV2RPool'
import type { ComposableStablePoolCore } from './ComposableStablePoolCore'

// Fee 0.001 = swapFeePercentage / 1e18
// swapGasCostBuy and sell are the same so using buy only
export class ComposableStableRPool extends BalV2RPool<ComposableStablePoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    let outWithFlow
    let input
    if (direction) {
      input = Math.floor(amountIn - this.flow0) // sensitivity for very small pools - check OBExtractor
      if (input <= 0) {
        return {
          out: 0,
          gasSpent: this.swapGasCostBuy,
        }
      }
      out = this.core.calcOutByIn(input, this.index0, this.index1)
      outWithFlow = -this.flow1 + out
    } else {
      input = Math.floor(amountIn - this.flow1) // sensitivity for very small pools - check OBExtractor
      if (input <= 0)
        return {
          out: 0,
          gasSpent: this.swapGasCostBuy,
        }

      out = this.core.calcOutByIn(input, this.index1, this.index0)
      outWithFlow = -this.flow0 + out
    }
    if (outWithFlow < 0) {
      return {
        out: 0,
        gasSpent: this.swapGasCostBuy,
      }
    }

    return {
      out: outWithFlow,
      gasSpent: this.swapGasCostBuy,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let inp
    let inpWithFlow
    let output

    if (direction) {
      output = Math.round(amountOut + this.flow1) // sensitivity for very small pools - check OBExtractor

      if (output <= 0)
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent: this.swapGasCostBuy,
        }

      inp = this.core.calcInByOut(output, this.index0, this.index1)
      inpWithFlow = inp - this.flow0
    } else {
      output = Math.round(amountOut + this.flow0) // sensitivity for very small pools - check OBExtractor
      if (output <= 0)
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent: this.swapGasCostBuy,
        }

      inp = this.core.calcInByOut(output, this.index1, this.index0)
      inpWithFlow = inp - this.flow1
    }

    return {
      inp: Math.max(inpWithFlow, 0),
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction)
      return this.core.calcCurrentPriceWithoutFee(this.index0, this.index1)
    else return this.core.calcCurrentPriceWithoutFee(this.index1, this.index0)
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override poolType(): PoolType {
    return PoolType.ComposableStablePool
  }

  override getAllTokens(): RToken[] {
    const bptIndex = this.core.getBptIdx()
    if (bptIndex === null) return []
    const bptToken = this.core.tokens[bptIndex]
    if (!bptToken) return []

    return this.core.tokens
  }
}
