import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { formatUnits } from 'viem'
import { BalancerV2Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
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
    let out = 0n
    try {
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

      if (amountIn > MathSol.mulDownFixed(Bi, MAX_IN_RATIO)) {
        throw new BalancerV2Error(this.core.poolId, 'Maximum ratio exceeded')
      }
      // Subtract by fees
      const Ai =
        BigInt(Math.round(amountIn)) -
        MathSol.mulUpFixed(
          BigInt(Math.round(amountIn)),
          BigInt(this.core.fee * 1e18),
        )

      const exponent = MathSol.divDownFixed(Wi, Wo)
      const denominator = MathSol.add(Bi, Ai)
      const base = MathSol.divUpFixed(Bi, denominator)
      const power = base === 1n ? 1n : MathSol.powUpFixed(base, exponent)
      out = MathSol.mulDownFixed(Bo, MathSol.complementFixed(power))
    } catch (e) {
      logger.error(
        'Encountered error during BalV2WeightedRPool calcOutByIn',
        e,
        [
          this.core.currentReserves().map((r) => r.toString()),
          this.core.currentFlow,
          this.core.reserves.map((r) => r.toString()),
          amountIn,
          direction,
          this.core.tokens.map((t) => t.address),
        ],
      )
      throw e
    }

    return { out: Number(out), gasSpent: this.swapGasCost }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let inp = 0n
    try {
      const i = direction ? this.index0 : this.index1
      const o = direction ? this.index1 : this.index0

      // Update Bi and Bo depending on previous flow
      const currentInputReserve = this.core.currentReserve(i)
      const currentOutputReserve = this.core.currentReserve(o)
      if (!currentInputReserve || !currentOutputReserve) {
        return { inp: Number.POSITIVE_INFINITY, gasSpent: this.swapGasCost }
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
      inp = MathSol.divUpFixed(
        amountIn,
        MathSol.complementFixed(BigInt(this.core.fee * 1e18)),
      )
    } catch (e) {
      logger.error(
        'Encountered error during BalV2WeightedRPool calcInByOut',
        e,
        [
          this.core.currentReserves().map((r) => r.toString()),
          this.core.currentFlow,
          this.core.reserves.map((r) => r.toString()),
          amountOut,
          direction,
          this.core.tokens.map((t) => t.address),
        ],
      )

      throw e
    }

    return { inp: Number(inp), gasSpent: this.swapGasCost }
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
        pools.push(new BalV2WeightedRPool(this, i, j))
    return pools
  }
}
