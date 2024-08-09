import type { Address } from 'viem'

import { PoolType, RPool, type RToken } from './RPool.js'

export class BridgeUnlimited extends RPool {
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    swapGasCost = 150_000,
  ) {
    super(address as Address, token0, token1, fee, -1n, -1n, 0, swapGasCost)
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        out: Math.floor(amountIn * (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    const out = amountIn * 10 ** exponent

    return { out: Math.floor(out * (1 - this.fee)), gasSpent: this.swapGasCost }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        inp: Math.floor(amountOut / (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    const exponent = !direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals
    const inp = amountOut * 10 ** exponent

    return { inp: Math.floor(inp / (1 - this.fee)), gasSpent: this.swapGasCost }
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
