import { Address } from 'viem'
import { ConstantProductRPool } from './PrimaryPools'
import { RToken } from './RPool'

const ROUND_PRECISION_WEI = 4

export class BexCrocSwapRPool extends ConstantProductRPool {
  constructor(
    // CrocSwapDex Address
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    public readonly poolIdx: number,
    public readonly beraCrocMultiSwap: Address,
  ) {
    super(address, token0, token1, fee, reserve0, reserve1)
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
