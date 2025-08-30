import type { Address } from 'viem'
import { routeGasEstimates } from '../router'
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited'
import type { RToken } from './RPool.js'
import { PoolType } from './types'

/**
 * Token0 is the wbera, token1 is the ybera
 */
export class YBERAPool extends BridgeUnlimited {
  // Address is the factory, and is the same for all pools
  constructor(token0: RToken, token1: RToken) {
    super(
      token1.address as Address,
      token0,
      token1,
      0,
      routeGasEstimates.YBERA_DEPOSIT,
      routeGasEstimates.YBERA_WITHDRAW,
    )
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
