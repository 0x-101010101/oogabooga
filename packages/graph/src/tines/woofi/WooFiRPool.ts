import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { routeGasEstimates } from '../../router'
import { MultiTokenRPool } from '../MultiTokenRPool'
import { PoolType, type RToken } from '../types'
import { WooFiError } from './error'
import type { WoofiPoolCore } from './WooFiPoolCore'

export class WooFiRPool extends MultiTokenRPool {
  flow0 = 0
  flow1 = 0

  constructor(
    readonly core: WoofiPoolCore,
    readonly index0: number,
    readonly index1: number,
    readonly singleSidedPool: Address,
  ) {
    invariant(core.tokenStates[index0], 'Index0 token is undefined')
    invariant(core.tokenStates[index1], 'Index1 token is undefined')
    super(
      core.router,
      core.tokenStates[index0].token,
      core.tokenStates[index1].token,
      Number(core.tokenStates[index0].feeRate) / 1000,
      core.tokenStates[index0].reserve,
      core.tokenStates[index1].reserve,
      undefined,
      routeGasEstimates.WOOFI_BUY,
      routeGasEstimates.WOOFI_SELL,
    )
    this.core = core
    this.index0 = index0
    this.index1 = index1
  }

  override updateReserves(_res0: bigint, _res1: bigint) {
    logger.error('WooFiRPool.updateReserves not expected to be used')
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
    return `${this.address}_${this.index0}_${this.index1}`
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    let out
    let outWithFlow
    const input = Math.floor(amountIn - this.flow0) // sensitivity for very small pools - check OBExtractor
    if (input < 0) {
      throw new WooFiError(
        this.uniqueID(),
        `WooFiRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow0: ${this.flow0}`,
      )
    }

    if (!direction) out = this.core.calcOutByIn(input, this.index1, this.index0)
    else out = this.core.calcOutByIn(input, this.index0, this.index1)

    outWithFlow = -this.flow1 + out
    if (outWithFlow < 0) {
      throw new WooFiError(
        this.uniqueID(),
        `WooFiRPool.calcOutByIn output should be greater than 0: out:${out} outWithFlow: ${outWithFlow}`,
      )
    }

    return {
      out: outWithFlow,
      gasSpent: this.swapGasCostSell,
    }
  }

  override calcInByOut(
    _amountOut: number,
    _direction: boolean,
  ): { inp: number; gasSpent: number } {
    throw new WooFiError(this.uniqueID(), 'Not supported')
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const token0 = direction ? this.index0 : this.index1
    const token1 = direction ? this.index1 : this.index0
    return this.core.calcCurrentPriceWithoutFee(token0, token1)
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override poolType(): PoolType {
    return PoolType.WooFi
  }

  override getAllTokens(): RToken[] {
    return this.core.tokenStates.map((ts) => ts.token)
  }

  override getMultiTokenPoolUniqueID(): string {
    return this.core.router
  }
}
