import type { Address } from 'viem'
import SingleSideLiquidity from '../error/SingleSideLiquidityError'
import { routeGasEstimates } from '../router'
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from './RPool'

/**
 * Token0 is the wbera, token1 is the ybera
 */
export class SWBERARPool extends BridgeUnlimited {
  constructor(token0: RToken, token1: RToken) {
    super(
      // Address is the factory, and is the same for all pools
      token1.address as Address,
      token0,
      token1,
      0,
      routeGasEstimates.SWBERA_DEPOSIT,
      // Single sided
      0,
    )
    // can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }
    return super.calcOutByIn(amountIn, true)
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }
    return super.calcInByOut(amountOut, true)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
