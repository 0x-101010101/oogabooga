import type { Address } from 'viem'
import SingleSideLiquidity from '../../error/SingleSideLiquidityError'
import { routeGasEstimates } from '../../router'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../types'

/**
 * Token0 is the wHype, token1 is the stHype
 */
export class StHypeRPool extends BridgeUnlimited {
  constructor(address: Address, token0: RToken, token1: RToken) {
    super({
      address,
      token0,
      token1,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.STHYPE_DEPOSIT,
      swapGasCostSell: 0,
    })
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
