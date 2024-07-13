import type { Address } from 'viem'
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from './RPool'

export class HoneySwapRPool extends BridgeUnlimited {
  // Address is the factory, and is the same for all pools
  constructor(address: Address, token0: RToken, token1: RToken, fee: number) {
    super(address, token0, token1, fee, 150_000)
  }

  override poolType(): PoolType {
    return PoolType.Stablecoin
  }
}
