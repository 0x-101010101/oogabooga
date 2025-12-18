import type { Address } from 'viem'
import SingleSideLiquidity from '../../error/SingleSideLiquidityError'
import { routeGasEstimates } from '../../router'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../types'

/**
 * Token0 is the wbera, token1 is the pBera
 */
export class PBERARPool extends BridgeUnlimited {
  constructor(stacker: Address, token0: RToken, token1: RToken) {
    super({
      address: stacker,
      token0,
      token1,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.PBERA_DEPOSIT,
      swapGasCostSell: routeGasEstimates.PBERA_DEPOSIT, // Default to same as buy
    })

    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcOutByIn(amountIn, direction)
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcInByOut(amountOut, direction)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `PBERA:${this.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
