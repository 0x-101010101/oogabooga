import { type Address, maxUint256 } from 'viem'
import { RPool, type RToken } from './RPool.js'
import { PoolType } from './types'

export class BridgeUnlimited extends RPool {
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    swapGasCostBuy = 150_000,
    swapGasCostSell = 150_000,
  ) {
    super(
      address as Address,
      token0,
      token1,
      fee,
      -1n,
      -1n,
      0,
      swapGasCostBuy,
      swapGasCostSell,
    )
  }

  override getReserve0() {
    return maxUint256
  }
  override getReserve1() {
    return maxUint256
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        out: Math.floor(amountIn * (1 - this.fee)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    const out = amountIn * 10 ** exponent

    return {
      out: Math.floor(out * (1 - this.fee)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        inp: Math.floor(amountOut / (1 - this.fee)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    const exponent = !direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals
    const inp = amountOut * 10 ** exponent

    return {
      inp: Math.floor(inp / (1 - this.fee)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    return 10 ** exponent
  }

  override alwaysAppropriateForPricing() {
    return true
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}`
  }
}
