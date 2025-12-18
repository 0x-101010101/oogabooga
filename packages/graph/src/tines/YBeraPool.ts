import type { Address } from 'viem'
import { routeGasEstimates } from '../router'
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from './types'

/**
 * Token0 is the wbera, token1 is the ybera
 */
export class YBERAPool extends BridgeUnlimited {
  // Address is the factory, and is the same for all pools
  constructor(token0: RToken, token1: RToken) {
    super({
      address: token1.address as Address,
      token0,
      token1,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.YBERA_DEPOSIT,
      swapGasCostSell: routeGasEstimates.YBERA_WITHDRAW,
    })
    // can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `YBERA:${this.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
