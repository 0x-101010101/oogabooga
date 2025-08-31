import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types'

/**
 * token0 is the base = honey currently
 * token1 is the token = bero currently
 */
export class BeradromeRPool extends RPool {
  reserve0Number: number
  reserve1Number: number

  readonly virtualReserve0Number: number
  virtualReserve0: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    virtualReserve0: bigint,
    reserve0: bigint,
    reserve1: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      0.003,
      reserve0,
      reserve1,
      undefined,
      routeGasEstimates.BERADROME_BUY,
      routeGasEstimates.BERADROME_SELL,
    )
    this.virtualReserve0 = virtualReserve0
    this.virtualReserve0Number = Number(virtualReserve0 || '0')
    this.reserve0Number = Number(reserve0 || '0')
    this.reserve1Number = Number(reserve1 || '0')
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve0Number = Number(res0)
    this.reserve1 = res1
    this.reserve1Number = Number(res1)
  }

  override poolType(): PoolType {
    return PoolType.BondingCurve
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    // If selling
    if (!direction) {
      if (
        amountIn >
        (this.reserve1Number * this.reserve0Number) / this.virtualReserve0Number
      ) {
        throw new LowLiquidityError(
          this.uniqueID(),
          'BD: ExceedsSwapMarketReserves',
        )
      }
    }

    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const out = (y * amountIn) / (x / (1 - this.fee) + amountIn)

    return {
      out,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const amountInWithoutFee = Math.floor(amountIn * (1 - this.fee) * 1000) // rounding of amount without fee
    const out = (y * amountInWithoutFee) / (x * 1000 + amountInWithoutFee)
    return Math.floor(out) // rounding of output
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    // TODO: check if selling

    const input = (x * amountOut) / (1 - this.fee) / (y - amountOut)
    return {
      inp: input,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(0, direction, false)
  }

  calcPrice(
    amountIn: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const oneMinusFee = takeFeeIntoAccount ? 1 - this.fee : 1
    const xf = x / oneMinusFee
    return (y * xf) / (xf + amountIn) / (xf + amountIn)
  }
}
