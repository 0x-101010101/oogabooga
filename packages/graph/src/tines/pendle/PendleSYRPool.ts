import type { Address } from 'viem'
import { routeGasEstimates } from '../../router'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../types'

/**
 * Token0 is the asset, token1 is the sy token
 */
export class PendleSYRPool extends BridgeUnlimited {
  // Address is the factory, and is the same for all pools
  constructor(token0: RToken, token1: RToken) {
    super({
      address: token1.address as Address,
      token0,
      token1,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.PENDLE_SY_DEPOSIT,
      swapGasCostSell: routeGasEstimates.PENDLE_SY_REDEEM,
    })
    // PY can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `PSY:${this.address}-${this.token0.address}-${this.token1.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
