import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { MultiTokenRPool } from '../MultiTokenRPool'
import { PoolType, type RToken } from '../types'
import type { Closure } from './Closure'
import { BurveError } from './errors'
import type { MultiPool } from './MultiPool'

export class BurveRPool extends MultiTokenRPool {
  flow0 = 0
  flow1 = 0
  closure: Closure

  constructor(
    readonly multiPool: MultiPool,
    readonly cid: number,
    readonly index0: number,
    readonly index1: number,
    override readonly swapGasCostSell: number,
    override readonly swapGasCostBuy: number,
  ) {
    const closure = multiPool.getClosure(cid)
    invariant(!!closure, `Nonexistent closure ${cid}`)

    super(
      multiPool.metadata.address,
      closure.multiPool.metadata.tokens[index0],
      closure.multiPool.metadata.tokens[index1],
      closure.multiPool.getTax(index0, index1),
      multiPool.adjustor.toReal(
        multiPool.getToken(index0),
        closure.balances[index0] || 0n,
        false,
      ),
      multiPool.adjustor.toReal(
        multiPool.getToken(index1),
        closure.balances[index1] || 0n,
        false,
      ),
      undefined,
      swapGasCostSell,
      0,
    )

    this.closure = closure
  }

  override updateReserves(_res0: bigint, _res1: bigint) {
    logger.error('BurveRPool.updateReserves not expected to be used')
  }

  override setCurrentFlow(flow0: number, flow1: number) {
    const roundedFlow0 = Math.round(flow0)
    const roundedFlow1 = Math.round(flow1)
    this.closure.applyReserveChange(this.index0, roundedFlow0 - this.flow0)
    this.closure.applyReserveChange(this.index1, roundedFlow1 - this.flow1)
    this.flow0 = roundedFlow0
    this.flow1 = roundedFlow1
  }

  override cleanTmpData() {
    this.flow0 = 0
    this.flow1 = 0
    this.closure.cleanTmpData()
  }

  override uniqueID(): string {
    return `${this.closure.UUID}_${this.index0}_${this.index1}`
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    let outWithFlow
    let input
    if (direction) {
      input = Math.floor(amountIn - this.flow0)
      if (input < 0) {
        throw new BurveError(
          this.address,
          `BurveRPool.calcOutByIn amountIn should be greater than flow0: amountIn: ${amountIn} flow0: ${this.flow0}`,
        )
      }
      out = this.closure.calcOutByIn(input, this.index0, this.index1)
      outWithFlow = -this.flow1 + out
    } else {
      input = Math.floor(amountIn - this.flow1)
      if (input < 0) {
        throw new BurveError(
          this.address,
          `BurveRPool.calcOutByIn amountIn should be greater than flow1: amountIn: ${amountIn} flow1: ${this.flow1}`,
        )
      }
      out = this.closure.calcOutByIn(input, this.index1, this.index0)
      outWithFlow = -this.flow0 + out
    }

    if (outWithFlow < 0) {
      throw new BurveError(
        this.address,
        `BurveRPool.calcOutByIn output should be greater than 0: out:${out} outWithFlow: ${outWithFlow}`,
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
      output = Math.floor(amountOut + this.flow1)
      if (output < 0) {
        throw new BurveError(
          this.address,
          `BurveRPool.calcInByOut amountOut should be valid: amountOut: ${amountOut} flow1: ${this.flow1}`,
        )
      }
      inp = this.closure.calcInByOut(output, this.index0, this.index1)
      inpWithFlow = this.flow0 + inp
    } else {
      output = Math.floor(amountOut + this.flow0)
      if (output < 0) {
        throw new BurveError(
          this.address,
          `BurveRPool.calcInByOut amountOut should be valid: amountOut: ${amountOut} flow0: ${this.flow0}`,
        )
      }
      inp = this.closure.calcInByOut(output, this.index1, this.index0)
      inpWithFlow = this.flow1 + inp
    }

    if (inpWithFlow < 0) {
      throw new BurveError(
        this.address,
        `BurveRPool.calcInByOut input should be greater than 0: inp:${inp} inpWithFlow: ${inpWithFlow}`,
      )
    }

    return {
      inp: inpWithFlow,
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction) {
      return this.closure.calcCurrentPriceWithoutFee(this.index1, this.index0)
    }
    return this.closure.calcCurrentPriceWithoutFee(this.index0, this.index1)
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override poolType(): PoolType {
    return PoolType.Burve
  }

  override getAllTokens(): RToken[] {
    return this.multiPool.metadata.tokens
  }

  override getMultiTokenPoolUniqueID(): string {
    return this.multiPool.metadata.address
  }
}
