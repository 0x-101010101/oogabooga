import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import { MultiTokenRPool } from '../MultiTokenRPool'
import type { RToken } from '../types'
import { BalV2PoolCore } from './BalV2PoolCore'

export abstract class BalV2RPool<
  T extends BalV2PoolCore,
> extends MultiTokenRPool {
  flow0 = 0
  flow1 = 0

  constructor(
    readonly core: T,
    readonly index0: number,
    readonly index1: number,
    override readonly swapGasCostBuy: number,
    override readonly swapGasCostSell: number,
  ) {
    invariant(index0 < index1, 'Wrong BalV2Pool indexes')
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
      BalV2PoolCore.getPoolAddress(core.poolId),
      core.tokens[index0],
      core.tokens[index1],
      Number(core.fee) / 1e18,
      core.reserves[index0],
      core.reserves[index1],
      undefined,
      swapGasCostBuy,
      swapGasCostSell,
    )
    this.core = core
    this.index0 = index0
    this.index1 = index1
  }

  override updateReserves(_res0: bigint, _res1: bigint) {
    logger.error('BalV2Pool.updateReserves not expected to be used')
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const amountOut = Math.round(this.calcOutByIn(amountIn, direction).out)
    const [flow0, flow1] = direction
      ? [amountIn, -amountOut]
      : [-amountOut, amountIn]
    this.setCurrentFlow(flow0, flow1)
    return amountOut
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
    return `${this.core.vault}_${this.core.poolId}_${this.index0}_${this.index1}`
  }

  override getMultiTokenPoolUniqueID(): string {
    return this.core.poolId
  }

  override getAllTokens(): RToken[] {
    return this.core.tokens
  }
}
