import type { Address } from 'viem'

import { BridgeUnlimited } from './BridgeBidirectionalUnlimited.js'
import type { RToken } from './RPool.js'

export class HoneySwapV2BridgeUnlimited extends BridgeUnlimited {
  public basketModeEnabled: boolean

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    basketModeEnabled: boolean,
    swapGasCost = 150_000,
  ) {
    super(address as Address, token0, token1, fee, swapGasCost)
    this.basketModeEnabled = basketModeEnabled
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      // for now just return same for basket mode
      // TO-D0 BASET MODE
      if (this.basketModeEnabled) {
        return {
          out: Math.floor(amountIn * (1 - this.fee)),
          gasSpent: this.swapGasCost,
        }
      }
      return {
        out: Math.floor(amountIn * (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    const out = amountIn * 10 ** exponent

    // for now just return same for basket mode
    // TO-D0 BASET MODE
    if (this.basketModeEnabled) {
      return {
        out: Math.floor(out * (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }
    return { out: Math.floor(out * (1 - this.fee)), gasSpent: this.swapGasCost }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      // for now just return same for basket mode
      // TO-D0 BASET MODE
      if (this.basketModeEnabled) {
        return {
          inp: Math.floor(amountOut / (1 - this.fee)),
          gasSpent: this.swapGasCost,
        }
      }
      return {
        inp: Math.floor(amountOut / (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    const exponent = !direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    const inp = amountOut * 10 ** exponent

    // for now just return same for basket mode
    // TO-D0 BASET MODE
    if (this.basketModeEnabled) {
      return {
        inp: Math.floor(inp / (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    return { inp: Math.floor(inp / (1 - this.fee)), gasSpent: this.swapGasCost }
  }
}
