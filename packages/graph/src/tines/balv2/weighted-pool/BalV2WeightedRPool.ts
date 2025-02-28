import invariant from 'tiny-invariant'
import { formatUnits } from 'viem'
import { BalancerV2Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { PoolType } from '../../RPool'
import { MathSol } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { BalV2RPool } from '../BalV2RPool'

const MAX_IN_RATIO = BigInt(0.3e18)

// Fee 0.001 = swapFeePercentage / 1e18
// Math taken rom  https://github.com/balancer/balancer-sor/blob/master/src/pools/weightedPool/weightedMath.ts
export class BalV2WeightedRPool extends BalV2RPool<BalV2WeightedPoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const i = direction ? this.index0 : this.index1
    const o = direction ? this.index1 : this.index0

    const currentInputReserve = this.core.currentReserve(i)
    const currentOutputReserve = this.core.currentReserve(o)

    if (!currentInputReserve || !currentOutputReserve) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `BalancerV2(Weighted): empty reserve input ${i} output ${o}`,
      )
    }

    invariant(this.core.weights[i], 'Balv2Weighted calcOutByIn weights[i]')
    invariant(this.core.weights[o], 'Balv2Weighted calcOutByIn weights[o]')

    // Update Bi and Bo depending on previous flow
    const Bi = this.core.currentReserve(i)
    const Bo = this.core.currentReserve(o)
    const Wi = this.core.weights[i]
    const Wo = this.core.weights[o]

    invariant(this.core.reserves[i], 'BalV2Weighted calcOutByIn reserves[i]')
    if (amountIn > MathSol.mulDownFixed(this.core.reserves[i], MAX_IN_RATIO)) {
      throw new BalancerV2Error(this.core.poolId, 'Maximum ratio exceeded')
    }
    // Subtract by fees
    const Ai =
      BigInt(Math.round(amountIn)) -
      MathSol.mulUpFixed(BigInt(Math.round(amountIn)), this.core.fee)

    const exponent = MathSol.divDownFixed(Wi, Wo)
    const denominator = MathSol.add(Bi, Ai)
    const base = MathSol.divUpFixed(Bi, denominator)
    const power = base === 1n ? 1n : MathSol.powUpFixed(base, exponent)
    const out = MathSol.mulDownFixed(Bo, MathSol.complementFixed(power))

    return {
      out: Number(out),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const i = direction ? this.index0 : this.index1
    const o = direction ? this.index1 : this.index0

    // Update Bi and Bo depending on previous flow
    const currentInputReserve = this.core.currentReserve(i)
    const currentOutputReserve = this.core.currentReserve(o)
    if (!currentInputReserve || !currentOutputReserve) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    invariant(
      this.core.weights[i],
      'BalV2Weighted calcInByOut: current reserve i',
    )
    invariant(
      this.core.weights[o],
      'BalV2Weighted calcInByOut: current reserve o',
    )

    const Bi = this.core.currentReserve(i)
    const Bo = this.core.currentReserve(o)
    const Wi = this.core.weights[i]
    const Wo = this.core.weights[o]
    const Ao = BigInt(Math.round(amountOut))

    const base = MathSol.divUpFixed(Bo, Bo - Ao)
    const exponent = MathSol.divUpFixed(Wo, Wi)
    const power = base === 1n ? 1n : MathSol.powUpFixed(base, exponent)
    const ratio = MathSol.sub(power, MathSol.ONE)
    const amountIn = MathSol.mulUpFixed(Bi, ratio)

    // Add fees
    const inp = MathSol.divUpFixed(
      amountIn,
      MathSol.complementFixed(this.core.fee),
    )

    return {
      inp: Number(inp),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    // Had to reverse as the denomination was inverted
    const i = !direction ? this.index0 : this.index1
    const o = !direction ? this.index1 : this.index0

    // Update Bi and Bo depending on previous flow
    const Bi = Number(this.core.currentReserve(i))
    const Bo = Number(this.core.currentReserve(o))
    invariant(this.core.weights[i], 'BalV2Weighted price: weights[i]')
    invariant(this.core.weights[o], 'BalV2Weighted price: weights[o]')

    const wi = Number(formatUnits(this.core.weights[i], 18))
    const wo = Number(formatUnits(this.core.weights[o], 18))

    return Bi / wi / (Bo / wo)
  }

  override poolType(): PoolType {
    return PoolType.WeightedPool
  }
}

export type BalV2WeightedPoolCoreConstructorParams =
  BalV2PoolConstructorParams & {
    weights: bigint[]
  }

export class BalV2WeightedPoolCore extends BalV2PoolCore {
  weights: bigint[]

  constructor({
    vault,
    tokens,
    fee,
    poolId,
    reserves,
    weights,
  }: BalV2WeightedPoolCoreConstructorParams) {
    super({ vault, tokens, poolId, fee, reserves })
    this.weights = weights
  }

  override updateCore({
    weights,
    ...baseParams
  }: BalV2WeightedPoolCoreConstructorParams): void {
    super.updateCore(baseParams)
    this.weights = weights
  }

  createRPool(): BalV2WeightedRPool[] {
    const pools: BalV2WeightedRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i)
      for (let j = i + 1; j < this.tokens.length; ++j)
        pools.push(
          new BalV2WeightedRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
            routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
          ),
        )
    return pools
  }
}
