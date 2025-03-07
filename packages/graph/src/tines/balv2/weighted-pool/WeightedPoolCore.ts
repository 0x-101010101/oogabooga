import invariant from 'tiny-invariant'
import { formatUnits } from 'viem'
import { BalancerV2Error } from '../../../error'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { routeGasEstimates } from '../../../router'
import { MathSol } from '../BalV2Math'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import { WeightedRPool } from './WeightedRPool'

export type WeightedPoolCoreConstructorParams = BalV2PoolConstructorParams & {
  weights: bigint[]
}

const MAX_IN_RATIO = BigInt(0.3e18)

export class WeightedPoolCore extends BalV2PoolCore {
  weights: bigint[]

  constructor({
    vault,
    tokens,
    fee,
    poolId,
    reserves,
    weights,
  }: WeightedPoolCoreConstructorParams) {
    super({ vault, tokens, poolId, fee, reserves })
    this.weights = weights
  }

  override updateCore({
    weights,
    ...baseParams
  }: WeightedPoolCoreConstructorParams): void {
    super.updateCore(baseParams)
    this.weights = weights
  }

  calcOutByIn(
    amountInDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    invariant(
      this.weights[inpIndex],
      `WeightedPoolCore.calcOutByIn weights[${inpIndex}]`,
    )
    invariant(
      this.weights[outIndex],
      `WeightedPoolCore.calcOutByIn weights[${outIndex}]`,
    )
    invariant(
      this.currentFlow[inpIndex] !== undefined,
      `WeightedPoolCore.calcOutByIn currentFlow[${inpIndex}]`,
    )
    invariant(
      this.currentFlow[outIndex] !== undefined,
      `WeightedPoolCore.calcOutByIn currentFlow[${outIndex}]`,
    )
    invariant(
      this.reserves[inpIndex],
      `WeightedPoolCore.calcOutByIn reserves[${inpIndex}]`,
    )
    invariant(
      this.reserves[outIndex],
      `WeightedPoolCore.calcOutByIn reserves[${outIndex}]`,
    )

    const weightInput = this.weights[inpIndex]
    const weightoutput = this.weights[outIndex]

    if (
      amountInDiff + this.currentFlow[inpIndex] >
      MathSol.mulDownFixed(this.reserves[inpIndex], MAX_IN_RATIO)
    ) {
      throw new BalancerV2Error(this.poolId, 'Maximum ratio exceeded')
    }

    const balanceInput =
      BigInt(this.currentFlow[inpIndex]) + this.reserves[inpIndex]
    const balanceOutput =
      BigInt(this.currentFlow[outIndex]) + this.reserves[outIndex]

    if (!balanceInput || !balanceOutput) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolId}_${inpIndex}_${outIndex}`,
        `BalancerV2(Weighted): empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    const AmountIn =
      BigInt(Math.round(amountInDiff)) -
      MathSol.mulUpFixed(BigInt(Math.round(amountInDiff)), this.fee)

    const exponent = MathSol.divDownFixed(weightInput, weightoutput)
    const denominator = MathSol.add(balanceInput, AmountIn)
    const base = MathSol.divUpFixed(balanceInput, denominator)
    const power = base === 1n ? 1n : MathSol.powUpFixed(base, exponent)
    const out = MathSol.mulDownFixed(
      balanceOutput,
      MathSol.complementFixed(power),
    )

    return Number(out)
  }

  calcInByOut(
    amountOutDiff: number,
    inpIndex: number,
    outIndex: number,
  ): number {
    invariant(
      this.currentFlow[inpIndex] !== undefined,
      `WeightedPoolCore.calcInByOut currentFlow[${inpIndex}]`,
    )
    invariant(
      this.currentFlow[outIndex] !== undefined,
      `WeightedPoolCore.calcInByOut currentFlow[${outIndex}]`,
    )
    invariant(
      this.reserves[inpIndex],
      `WeightedPoolCore.calcInByOut reserves[${inpIndex}]`,
    )
    invariant(
      this.reserves[outIndex],
      `WeightedPoolCore.calcInByOut reserves[${outIndex}]`,
    )
    invariant(
      this.weights[inpIndex],
      `WeightedPoolCore.calcInByOut weights[${inpIndex}]`,
    )
    invariant(
      this.weights[outIndex],
      `WeightedPoolCore.calcInByOut weights[${outIndex}]`,
    )

    const balanceInput =
      BigInt(this.currentFlow[inpIndex]) + this.reserves[inpIndex]
    const balanceOutput =
      BigInt(this.currentFlow[outIndex]) + this.reserves[outIndex]

    if (!balanceInput || !balanceOutput) {
      throw new LowLiquidityError(
        `${this.vault}_${this.poolId}_${inpIndex}_${outIndex}`,
        `BalancerV2(Weighted): empty reserve input ${inpIndex} output ${outIndex}`,
      )
    }

    const weightInput = this.weights[inpIndex]
    const weightoutput = this.weights[outIndex]

    const Ao = BigInt(Math.round(amountOutDiff))

    const base = MathSol.divUpFixed(balanceOutput, balanceOutput - Ao)
    const exponent = MathSol.divUpFixed(weightoutput, weightInput)
    const power = base === 1n ? 1n : MathSol.powUpFixed(base, exponent)
    const ratio = MathSol.sub(power, MathSol.ONE)
    const amountIn = MathSol.mulUpFixed(balanceInput, ratio)

    const inp = MathSol.divUpFixed(amountIn, MathSol.complementFixed(this.fee))

    return Number(inp)
  }

  calcCurrentPriceWithoutFee(index0: number, index1: number): number {
    invariant(
      this.currentFlow[index0] !== undefined,
      `WeightedPoolCore.calcInByOut currentFlow[${index0}]`,
    )
    invariant(
      this.currentFlow[index1] !== undefined,
      `WeightedPoolCore.calcInByOut currentFlow[${index1}]`,
    )
    invariant(
      this.reserves[index0],
      `WeightedPoolCore.calcInByOut reserves[${index0}]`,
    )
    invariant(
      this.reserves[index1],
      `WeightedPoolCore.calcInByOut reserves[${index1}]`,
    )
    invariant(
      this.weights[index0],
      `WeightedPoolCore.calcInByOut weights[${index0}]`,
    )
    invariant(
      this.weights[index1],
      `WeightedPoolCore.calcInByOut weights[${index1}]`,
    )
    const balanceInput =
      BigInt(this.currentFlow[index0]) + this.reserves[index0]
    const balanceOutput =
      BigInt(this.currentFlow[index1]) + this.reserves[index1]

    const weightInput = Number(formatUnits(this.weights[index0], 18))
    const weightOutput = Number(formatUnits(this.weights[index1], 18))

    return (
      Number(balanceInput) /
      weightInput /
      (Number(balanceOutput) / weightOutput)
    )
  }

  createRPool(): WeightedRPool[] {
    const pools: WeightedRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i)
      for (let j = i + 1; j < this.tokens.length; ++j)
        pools.push(
          new WeightedRPool(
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
