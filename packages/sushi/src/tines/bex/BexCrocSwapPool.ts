import type { Address } from 'viem'
import { ConstantProductRPool } from '../PrimaryPools'
import type { RToken } from '../RPool'
import { type PoolIdx, PoolIdxFeesMap } from './constants'

export class BexCrocSwapRPool extends ConstantProductRPool {
  constructor(
    // CrocSwapDex Address
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    public readonly poolIdx: PoolIdx,
    public readonly beraCrocMultiSwap: Address,
  ) {
    if (reserve0 === 0n || reserve1 === 0n) {
      // Set both to 0n if any side is 0n
      super(address, token0, token1, PoolIdxFeesMap[poolIdx], 0n, 0n)
    } else {
      super(
        address,
        token0,
        token1,
        PoolIdxFeesMap[poolIdx],
        reserve0,
        reserve1,
      )
    }
  }

  override uniqueID() {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}-${
      this.poolIdx
    }`
  }
}
