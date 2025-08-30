import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError'
import SingleSideLiquidity from '../error/SingleSideLiquidityError'
import { RPool, type RToken } from './RPool.js'
import { PoolType } from './types'

// Making enum for ease of serialization.
export enum ERC4626SupportedDirection {
  BOTH = 0,
  DEPOSIT = 1,
  REDEEM = 2,
}

export class ERC4626RPool extends RPool {
  supportedDirection: ERC4626SupportedDirection

  constructor(
    address: Address,
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    // totalAsset
    reserve0: bigint,
    // totalSupply
    reserve1: bigint,
    swapCostBuy: number,
    swapCostSell: number,
    supportedDirection: ERC4626SupportedDirection,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      reserve0,
      reserve1,
      undefined,
      swapCostBuy,
      swapCostSell,
    )
    this.supportedDirection = supportedDirection
  }

  override poolType(): PoolType {
    return PoolType.Vault4626
  }

  protected totalAssets(): bigint {
    return this.reserve0
  }
  protected totalSupply(): bigint {
    return this.reserve1
  }

  protected convertToShares(assets: bigint): bigint {
    return (assets * this.totalSupply()) / this.totalAssets()
  }

  protected convertToAssets(shares: bigint): bigint {
    return (shares * this.totalAssets()) / this.totalSupply()
  }

  protected canDeposit(): boolean {
    return this.supportedDirection !== ERC4626SupportedDirection.REDEEM
  }

  protected canRedeem(): boolean {
    return this.supportedDirection !== ERC4626SupportedDirection.DEPOSIT
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const inp = BigInt(Math.round(amountIn))
    if (direction) {
      // deposit
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )

      return {
        out: Math.round(Number(this.convertToShares(inp))),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      // redeem
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )

      const out = this.convertToAssets(inp)
      if (out > this.totalAssets()) {
        throw new LowLiquidityError(this.uniqueID(), 'Not enough assets')
      }
      return {
        out: Math.round(Number(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const out = BigInt(Math.round(amountOut))
    if (direction) {
      // mint
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )
      return {
        inp: Number(this.convertToAssets(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      // withdraw
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )
      if (out > this.totalSupply()) {
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
        }
      }
      return {
        inp: Number(this.convertToShares(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      // buy
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )
      return Number(this.totalSupply()) / Number(this.totalAssets())
    } else {
      // sell
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )
      return Number(this.totalAssets()) / Number(this.totalSupply())
    }
  }
}
