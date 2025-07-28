import { getAddress } from 'viem'
import { routeGasEstimates } from '../../router'
import { ERC4626RPool, ERC4626SupportedDirection } from '../ERC4626RPool'
import type { RToken } from '../RPool'

export class OrigamiV2RPool extends ERC4626RPool {
  withdrawFee: number

  constructor(
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    withdrawFee: number,
  ) {
    super(
      // address of the vault
      getAddress(token1.address),
      token0,
      token1,
      reserve0,
      reserve1,
      // Taken from
      routeGasEstimates.ORIGAMI_V2_DEPOSIT,
      routeGasEstimates.ORIGAMI_V2_REDEEM,
      ERC4626SupportedDirection.BOTH,
    )
    this.withdrawFee = withdrawFee
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) {
      return super.calcOutByIn(amountIn, direction)
    } else {
      return super.calcOutByIn(amountIn * (1 - this.withdrawFee), false)
    }
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      return super.calcInByOut(amountOut, direction)
    } else {
      const { inp, gasSpent } = super.calcInByOut(amountOut, direction)
      return { inp: Math.round(inp * (1 - this.withdrawFee)), gasSpent }
    }
  }

  override uniqueID(): string {
    return `origami-${this.address}`
  }
}
