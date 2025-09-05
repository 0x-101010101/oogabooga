import invariant from 'tiny-invariant'
import LowLiquidityError from '../../error/LowLiquidityError'
import { MultiTokenRPool } from '../MultiTokenRPool'
import { PoolType, type RToken } from '../types'
import type { CurveStablePoolCore } from './CurveStablePoolCore'

export class CurveStableRPool extends MultiTokenRPool {
  flow0 = 0
  flow1 = 0

  constructor(
    readonly core: CurveStablePoolCore,
    readonly index0: number,
    readonly index1: number,
    override readonly swapGasCostBuy: number,
    override readonly swapGasCostSell: number,
  ) {
    invariant(index0 < index1, 'Wrong CurveStable pool indexes')
    invariant(core.tokens[index0], 'Index0 token is undefined')
    invariant(core.tokens[index1], 'Index1 token is undefined')
    invariant(
      core.reserves[index0] !== undefined,
      'Index0 reserves is undefined',
    )
    invariant(
      core.reserves[index1] !== undefined,
      'Index1 reserves is undefined',
    )

    super(
      core.poolAddress,
      core.tokens[index0]!,
      core.tokens[index1]!,
      Number(core.fee) / 1e10, // Convert from 1e10 precision to human readable fee
      core.reserves[index0]!,
      core.reserves[index1]!,
      undefined,
      swapGasCostBuy,
      swapGasCostSell,
    )

    this.core = core
    this.index0 = index0
    this.index1 = index1
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    let outWithFlow
    let input

    if (direction) {
      input = Math.floor(amountIn - this.flow0) // sensitivity for very small pools
      if (input < 0) {
        throw new LowLiquidityError(
          `${this.core.poolAddress}_${this.index0}_${this.index1}`,
          `CurveStableRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow0: ${this.flow0}`,
        )
      }
      out = this.core.calcOutByIn(input, this.index0, this.index1)
      outWithFlow = -this.flow1 + out
    } else {
      input = Math.floor(amountIn - this.flow1) // sensitivity for very small pools
      if (input < 0) {
        throw new LowLiquidityError(
          `${this.core.poolAddress}_${this.index0}_${this.index1}`,
          `CurveStableRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow1: ${this.flow1}`,
        )
      }
      invariant(
        input >= 0,
        `CurveStableRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow1: ${this.flow1}`,
      )
      out = this.core.calcOutByIn(input, this.index1, this.index0)
      outWithFlow = -this.flow0 + out
    }

    if (outWithFlow < 0) {
      throw new LowLiquidityError(
        `${this.core.poolAddress}_${this.index0}_${this.index1}`,
        `CurveStableRPool.calcOutByIn output should be greater than 0: out:${out} outWithFlow: ${outWithFlow}`,
      )
    }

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
    let output

    if (direction) {
      output = Math.round(amountOut + this.flow1) // sensitivity for very small pools

      if (output < 0) {
        throw new LowLiquidityError(
          `${this.core.poolAddress}_${this.index0}_${this.index1}`,
          `CurveStableRPool.calcInByOut amountOut should be greater than 0: amountOut: ${amountOut} flow1: ${this.flow1}`,
        )
      }
      inp = this.core.calcInByOut(output, this.index0, this.index1)
      inpWithFlow = inp - this.flow0
    } else {
      output = Math.round(amountOut + this.flow0) // sensitivity for very small pools
      if (output < 0) {
        throw new LowLiquidityError(
          `${this.core.poolAddress}_${this.index0}_${this.index1}`,
          `CurveStableRPool.calcInByOut amountOut should be greater than 0: amountOut: ${amountOut} flow0: ${this.flow0}`,
        )
      }
      inp = this.core.calcInByOut(output, this.index1, this.index0)
      inpWithFlow = inp - this.flow1
    }

    if (inpWithFlow < 0) {
      throw new LowLiquidityError(
        `${this.core.poolAddress}_${this.index0}_${this.index1}`,
        `CurveStableRPool.calcInByOut input should be greater than 0: inp:${inp} inpWithFlow: ${inpWithFlow}`,
      )
    }

    return {
      inp: inpWithFlow,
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

  override updateReserves(_res0: bigint, _res1: bigint) {
    // CurveStable pools don't use this method directly
    // Updates are handled through the core
  }

  override setCurrentFlow(flow0: number, flow1: number) {
    const roundedFlow0 = Math.round(flow0)
    const roundedFlow1 = Math.round(flow1)
    this.core.applyReserveChange(this.index0, roundedFlow0 - this.flow0)
    this.core.applyReserveChange(this.index1, roundedFlow1 - this.flow1)
    this.flow0 = roundedFlow0
    this.flow1 = roundedFlow1
  }

  override cleanTmpData() {
    this.flow0 = 0
    this.flow1 = 0
    this.core.cleanTmpData()
  }

  override uniqueID(): string {
    return `${this.core.poolAddress}_${this.index0}_${this.index1}`
  }

  override poolType(): PoolType {
    return PoolType.CurveStable
  }

  override getMultiTokenPoolUniqueID(): string {
    return this.core.poolAddress
  }

  override getAllTokens(): RToken[] {
    return this.core.tokens
  }
}
