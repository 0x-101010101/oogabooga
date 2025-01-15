import type { Address } from 'viem'

import BasketModeError from '../error/BasketModeError.js'
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited.js'
import type { RToken } from './RPool.js'

export class HoneySwapV2BridgeUnlimited extends BridgeUnlimited {
  public forcedBasketMode: boolean
  public basketModeMint: boolean
  public basketModeRedeem: boolean

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    basketModeEnabled: boolean,
    swapGasCost = 150_000,
  ) {
    super(address as Address, token0, token1, fee, swapGasCost)
    this.forcedBasketMode = basketModeEnabled

    if (this.forcedBasketMode) {
      this.basketModeMint = true
      this.basketModeRedeem = true
    } else {
      this.basketModeMint = false
      this.basketModeRedeem = false
    }
  }

  public updateForcedBasketMode(forcedBasketMode: boolean): void {
    this.forcedBasketMode = forcedBasketMode
  }

  public updateBasketModeMint(isBasketMode: boolean): void {
    if (this.forcedBasketMode) this.basketModeMint = true
    this.basketModeMint = isBasketMode
  }

  public updateBasketModeRedeem(isBasketMode: boolean): void {
    if (this.forcedBasketMode) this.basketModeMint = true
    this.basketModeMint = isBasketMode
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      // for now just return same for basket mode
      // TO-D0 BASET MODE
      if (this.basketModeMint) {
        throw new BasketModeError(
          this.uniqueID(),
          `HoneySwap V2: Basket Mode Not Supported (Mint)`,
        )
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
    if (this.basketModeMint) {
      throw new BasketModeError(
        this.uniqueID(),
        `HoneySwap V2: Basket Mode Not Supported (Mint)`,
      )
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
      if (this.basketModeRedeem) {
        throw new BasketModeError(
          this.uniqueID(),
          `HoneySwap V2: Basket Mode Not Supported (Redeem)`,
        )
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
    if (this.basketModeRedeem) {
      throw new BasketModeError(
        this.uniqueID(),
        `HoneySwap V2: Basket Mode Not Supported (Redeem)`,
      )
    }

    return { inp: Math.floor(inp / (1 - this.fee)), gasSpent: this.swapGasCost }
  }
}
