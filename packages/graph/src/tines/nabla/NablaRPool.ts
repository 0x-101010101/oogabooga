import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { PoolType, RPool } from '../RPool'
import { NablaError } from './NablaError'
import type { NablaPoolCore } from './NablaPoolCore'

export class NablaRPool extends RPool {
  flow0 = 0
  flow1 = 0

  constructor(
    readonly core: NablaPoolCore,
    readonly index0: number,
    readonly index1: number,
    readonly singleSidedPool: Address,
    override readonly swapGasCostSell: number,
  ) {
    invariant(core.poolStates[index0], 'Index0 token is undefined')
    invariant(core.poolStates[index1], 'Index1 token is undefined')
    super(
      singleSidedPool,
      core.poolStates[index0].asset,
      core.poolStates[index1].asset,
      Number(core.poolStates[index0].fee),
      core.poolStates[index0].reserve,
      core.poolStates[index1].reserve,
      undefined,
      swapGasCostSell,
      0,
    )
    this.core = core
    this.index0 = index0
    this.index1 = index1
  }

  override updateReserves(_res0: bigint, _res1: bigint) {
    logger.error('Nabla.updateReserves not expected to be used')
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
    return `${this.core.router}_${this.address}`
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new NablaError(
        this.address,
        'Only single sided trades are supported',
      )
    }
    let out
    let outWithFlow
    const input = Math.floor(amountIn - this.flow0) // sensitivity for very small pools - check OBExtractor
    if (input < 0) {
      throw new NablaError(
        this.address,
        `NablaRPool.calcOutByIn amountIn should be greater than 0: amountIn: ${amountIn} flow0: ${this.flow0}`,
      )
    }
    out = this.core.calcOutByIn(input, this.index0, this.index1)
    outWithFlow = -this.flow1 + out

    if (outWithFlow < 0) {
      throw new NablaError(
        this.address,
        `NablaRPool.calcOutByIn output should be greater than 0: out:${out} outWithFlow: ${outWithFlow}`,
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
    throw new NablaError(this.address, 'Not supported')
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    // if (!direction) {
    //   throw new NablaError(
    //     this.address,
    //     'Only single sided trades are supported',
    //   )
    // }

    if (!direction) return 0

    return this.core.calcCurrentPriceWithoutFee(this.index0, this.index1)
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  override poolType(): PoolType {
    return PoolType.Nabla
  }

  getPriceData(): [string, ...string[]] {
    invariant(
      this.core.poolStates[this.index0] &&
        this.core.poolStates[this.index0]!.priceData.length > 0,
    )

    const [priceDataString, ...rest] =
      this.core.poolStates[this.index0]!.priceData

    return [priceDataString!, ...rest]
  }
}
