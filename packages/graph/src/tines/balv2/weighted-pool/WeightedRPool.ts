import invariant from 'tiny-invariant'
import { PoolType } from '../../RPool'
import { BalV2RPool } from '../BalV2RPool'
import type { WeightedPoolCore } from './WeightedPoolCore'

// Fee 0.001 = swapFeePercentage / 1e18
// Math taken rom  https://github.com/balancer/balancer-sor/blob/master/src/pools/weightedPool/weightedMath.ts
export class WeightedRPool extends BalV2RPool<WeightedPoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    let outWithFlow
    if (direction) {
      invariant(
        amountIn - this.flow0 >= 0,
        `WeighteRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow0: ${this.flow0}`,
      )
      out = this.core.calcOutByIn(
        amountIn - this.flow0,
        this.index0,
        this.index1,
      )
      outWithFlow = -this.flow1 + out
    } else {
      invariant(
        amountIn - this.flow1 >= 0,
        `WeighteRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow1: ${this.flow1}`,
      )

      out = this.core.calcOutByIn(
        amountIn - this.flow1,
        this.index1,
        this.index0,
      )
      outWithFlow = -this.flow0 + out
    }
    invariant(
      outWithFlow >= 0,
      `WeighteRPool.calcOutByIn output should be greater than 0: out:${out} outWithFlow: ${outWithFlow}`,
    )

    return {
      out: outWithFlow,
      gasSpent: this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let inp
    let inpWithFlow

    if (direction) {
      invariant(
        amountOut + this.flow1 >= 0,
        `WeighteRPool.calcInByOut amountOut should be greater than 0: amountOut: ${amountOut} flow1: ${this.flow1}`,
      )
      inp = this.core.calcInByOut(
        amountOut + this.flow1,
        this.index0,
        this.index1,
      )
      inpWithFlow = inp - this.flow0
    } else {
      invariant(
        amountOut + this.flow0 >= 0,
        `WeighteRPool.calcInByOut amountOut should be greater than 0: amountOut: ${amountOut} flow0: ${this.flow0}`,
      )
      inp = this.core.calcInByOut(
        amountOut + this.flow0,
        this.index1,
        this.index0,
      )
      inpWithFlow = inp - this.flow1
    }

    invariant(
      inpWithFlow >= 0,
      `WeighteRPool.calcInByOut input should be greater than 0: inp:${inp} inpWithFlow: ${inpWithFlow}`,
    )

    return {
      inp: inpWithFlow,
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction)
      return this.core.calcCurrentPriceWithoutFee(this.index0, this.index1)
    else return this.core.calcCurrentPriceWithoutFee(this.index1, this.index0)
  }

  override poolType(): PoolType {
    return PoolType.WeightedPool
  }
}
