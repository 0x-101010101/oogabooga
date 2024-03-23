import { Address } from 'viem'
import { PoolType, RPool, RToken } from './RPool.js'

export class BeradromeRedeemRPool extends RPool {
  constructor(address: Address, token0: RToken, token1: RToken) {
    super(address, token0, token1, 0, 0n, 0n)
  }

  override poolType(): PoolType {
    return PoolType.BondingCurveFloor
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    // If buying
    if (direction) {
      throw 'Beradrome Redeem only supports selling (redeem)'
    }

    return { out: amountIn, gasSpent: this.swapGasCost }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    // Should not accept buying. Only trading token1 for token0
    if (direction) {
      throw 'Beradrome Redeem only supports selling (redeem)'
    }

    return { inp: amountOut, gasSpent: this.swapGasCost }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(0, direction, false)
  }

  calcPrice(
    _amountIn: number,
    _direction: boolean,
    _takeFeeIntoAccount: boolean,
  ): number {
    return 1
  }

  override uniqueID(): string {
    return `bdr-${this.address}`
  }
}
