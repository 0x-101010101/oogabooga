import { Address } from 'viem'
import { ConstantProductRPool } from './PrimaryPools'
import { RToken } from './RPool'

export class BexCrocSwapPool extends ConstantProductRPool {
  constructor(
    // BeraCrocMultiSwap Address
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    public readonly poolIdx: number,
  ) {
    super(address, token0, token1, fee, reserve0, reserve1)
  }

  override uniqueID() {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}-${
      this.poolIdx
    }`
  }
}
