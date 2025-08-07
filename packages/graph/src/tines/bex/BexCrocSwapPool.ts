import type { Address } from 'viem'
import { routeGasEstimates } from '../../router'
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
    // assign both reserves to 0 if one of them is 0
    reserve0 = reserve1 === 0n ? 0n : reserve0
    reserve1 = reserve0 === 0n ? 0n : reserve1
    super(
      address,
      token0,
      token1,
      PoolIdxFeesMap[poolIdx],
      reserve0,
      reserve1,
      // TODO: hard coding for now since it is not being used
      routeGasEstimates.UNIV2_BUY,
      routeGasEstimates.UNIV2_SELL,
    )
  }

  override uniqueID() {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}-${
      this.poolIdx
    }`
  }
}
