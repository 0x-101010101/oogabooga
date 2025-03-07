import invariant from 'tiny-invariant'
import { PoolType } from '../../RPool'
import { BalV2RPool } from '../BalV2RPool'
import type { ComposableStablePoolCore } from './ComposableStablePoolCore'

// Fee 0.001 = swapFeePercentage / 1e18
export class ComposableStableRPool extends BalV2RPool<ComposableStablePoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    if (direction) {
      invariant(amountIn - this.flow0 >= 0)
      out =
        -this.flow1 +
        this.core.calcOutByIn(amountIn - this.flow0, this.index0, this.index1)
    } else {
      invariant(amountIn - this.flow1 >= 0)
      out =
        -this.flow0 +
        this.core.calcOutByIn(amountIn - this.flow1, this.index1, this.index0)
    }
    invariant(out >= 0)

    return {
      out,
      gasSpent: this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let inp
    if (direction) {
      inp =
        this.core.calcInByOut(
          amountOut + this.flow1,
          this.index0,
          this.index1,
        ) - this.flow0
    } else {
      inp =
        this.core.calcInByOut(
          amountOut + this.flow0,
          this.index1,
          this.index0,
        ) - this.flow1
    }
    invariant(inp >= 0)

    return {
      inp,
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
}
