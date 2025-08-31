import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types'

/**
 * Beradrome Redeem Pool
 * This pool is a special pool that is used to redeem Beradrome tokens.
 * Only utilizes `reserves0` state as `frReserves0`
 * Always trades the tokens 1 to 1
 * Trades in only one direction from token1 to token0
 */
export class BeradromeRedeemRPool extends RPool {
  // Reserve0 serves as the frReserves0
  // Updating reserves should only affect reserve0
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    frReserve0: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      frReserve0,
      0n,
      undefined,
      routeGasEstimates.BERADROME_REDEEM,
      routeGasEstimates.BERADROME_REDEEM,
    )
  }

  override poolType(): PoolType {
    return PoolType.BondingCurveFloor
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    // Should not accept buying. Only trading token1 for token0
    if (direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BDR: Only supports selling',
      )
    }
    if (amountIn > this.reserve0) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'BDR: Insufficient reserves to redeem',
      )
    }

    return {
      out: amountIn,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    // Should not accept buying. Only trading token1 for token0
    if (direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BDR: Only supports selling',
      )
    }
    if (amountOut > this.reserve0) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: Number.POSITIVE_INFINITY,
      }
    }

    return {
      inp: amountOut,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      return -1
    } else {
      return 1
    }
  }

  override uniqueID(): string {
    return `bdr-${this.address}`
  }
}
