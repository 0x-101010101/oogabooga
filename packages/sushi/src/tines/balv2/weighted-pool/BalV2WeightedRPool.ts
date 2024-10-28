import invariant from 'tiny-invariant'
import { type Address, type Hex, formatUnits } from 'viem'
import type { RToken } from '../../RPool'
import { MathSol } from '../BalV2Math'
import { BalV2PoolCore } from '../BalV2PoolCore'
import { BalV2RPool } from '../BalV2RPool'

// Fee 0.001 = swapFeePercentage / 1e18
// Math taken rom  https://github.com/balancer/balancer-sor/blob/master/src/pools/weightedPool/weightedMath.ts
export class BalV2WeightedRPool extends BalV2RPool<BalV2WeightedPoolCore> {
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const i = direction ? this.index0 : this.index1
    const o = direction ? this.index1 : this.index0

    invariant(this.core.reserves[i], 'Balv2Weighted calcOutByIn reserves[i]')
    invariant(this.core.reserves[o], 'Balv2Weighted calcOutByIn reserves[o]')
    invariant(this.core.weights[i], 'Balv2Weighted calcOutByIn weights[i]')
    invariant(this.core.weights[o], 'Balv2Weighted calcOutByIn weights[o]')

    // Update Bi and Bo depending on previous flow
    const Bi = this.core.reserves[i]
    const Bo = this.core.reserves[o]
    const Wi = this.core.weights[i]
    const Wo = this.core.weights[o]
    // Subtract by fees
    const Ai =
      BigInt(amountIn) -
      MathSol.mulUpFixed(BigInt(amountIn), BigInt(this.core.fee * 1e18))

    const exponent = MathSol.divDownFixed(Wi, Wo)
    const denominator = MathSol.add(Bi, Ai)
    const base = MathSol.divUpFixed(Bi, denominator)
    const power = MathSol.powUpFixed(base, exponent)
    const out = MathSol.mulDownFixed(Bo, MathSol.complementFixed(power))

    return { out: Number(out), gasSpent: this.swapGasCost }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const i = direction ? this.index0 : this.index1
    const o = direction ? this.index1 : this.index0

    // Update Bi and Bo depending on previous flow
    invariant(this.core.reserves[i], 'BalV2Weighted calcInByOut: reserves[i]')
    invariant(this.core.reserves[o], 'BalV2Weighted calcInByOut: reserves[o]')
    invariant(this.core.weights[i], 'BalV2Weighted calcInByOut: weights[i]')
    invariant(this.core.weights[o], 'BalV2Weighted calcInByOut: weights[o]')

    const Bi = this.core.reserves[i]
    const Bo = this.core.reserves[o]
    const Wi = this.core.weights[i]
    const Wo = this.core.weights[o]
    const Ao = BigInt(amountOut)

    const base = MathSol.divUpFixed(Bo, Bo - Ao)
    const exponent = MathSol.divUpFixed(Wo, Wi)
    const power = MathSol.powUpFixed(base, exponent)
    const ratio = MathSol.sub(power, MathSol.ONE)
    const amountIn = MathSol.mulUpFixed(Bi, ratio)

    // Add fees
    const inp = MathSol.divUpFixed(
      amountIn,
      MathSol.complementFixed(BigInt(this.core.fee * 1e18)),
    )

    return { inp: Number(inp), gasSpent: this.swapGasCost }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    // Had to reverse as the denomination was inverted
    const i = !direction ? this.index0 : this.index1
    const o = !direction ? this.index1 : this.index0

    // Update Bi and Bo depending on previous flow
    const Bi = Number(this.core.reserves[i])
    const Bo = Number(this.core.reserves[o])
    invariant(this.core.weights[i], 'BalV2Weighted price: weights[i]')
    invariant(this.core.weights[o], 'BalV2Weighted price: weights[o]')

    const wi = Number(formatUnits(this.core.weights[i], 18))
    const wo = Number(formatUnits(this.core.weights[o], 18))

    return Bi / wi / (Bo / wo)
  }
}

export class BalV2WeightedPoolCore extends BalV2PoolCore {
  // override calcOutDiff(inpDiff: number, from: number, to: number): number {
  //   throw new Error('Method not implemented.')
  // }
  // override calcCurrentPriceWithoutFee(from: number, to: number): number {
  //   throw new Error('Method not implemented.')
  // }

  constructor(
    vault: Address,
    tokens: RToken[],
    poolId: Hex,
    fee: number,
    reserves: bigint[],
    readonly weights: bigint[],
  ) {
    // TODO: handle deserialization
    super(vault, tokens, poolId, fee, reserves)
    this.weights = weights
  }
}

export function createBalV2WeightedRPoolsForMultiPool(
  vault: Address,
  tokens: RToken[],
  poolId: Hex,
  fee: number,
  reserves: bigint[],
  weights: bigint[],
) {
  const core = new BalV2WeightedPoolCore(
    vault,
    tokens,
    poolId,
    fee,
    reserves,
    weights,
  )
  const pools: BalV2WeightedRPool[] = []
  for (let i = 0; i < tokens.length; ++i)
    for (let j = i + 1; j < tokens.length; ++j)
      pools.push(new BalV2WeightedRPool(core, i, j))
  return pools
}
