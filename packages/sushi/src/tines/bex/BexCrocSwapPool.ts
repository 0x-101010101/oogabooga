import type { Address } from 'viem'
import { ConstantProductRPool } from '../PrimaryPools'
import type { RToken } from '../RPool'
import { type PoolIdx, PoolIdxFeesMap, ROUND_PRECISION_WEI } from './constants'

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
    super(address, token0, token1, PoolIdxFeesMap[poolIdx], reserve0, reserve1)
  }

  // Need to apply precision rounding to the output of the swap
  // Reference: https://github.com/CrocSwap/CrocSwap-protocol/blob/87bba79521e522a33badaf588e63cb5ac57a1b79/contracts/libraries/CurveRoll.sol#L474
  override calcOutByInReal(amountIn: number, direction: boolean) {
    return super.calcOutByInReal(amountIn, direction) - ROUND_PRECISION_WEI
  }

  // Need to apply precision rounding to the output of the swap
  override calcOutByIn(amountIn: number, direction: boolean) {
    const result = super.calcOutByIn(amountIn, direction)
    return {
      ...result,
      out: result.out - ROUND_PRECISION_WEI,
    }
  }

  override uniqueID() {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}-${
      this.poolIdx
    }`
  }
}
