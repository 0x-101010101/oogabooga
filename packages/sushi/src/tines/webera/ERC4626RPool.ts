import type { Address } from 'viem'
import LowLiquidityError from '../../error/LowLiquidityError'
import { PoolType, RPool, type RToken } from '../RPool'

export class ERC4626RPool extends RPool {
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
    typicalSwapGasCost: number,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      reserve0,
      reserve1,
      undefined,
      typicalSwapGasCost,
    )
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

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const inp = BigInt(Math.round(amountIn))
    if (direction) {
      // deposit
      return {
        out: Number(this.convertToShares(inp)),
        gasSpent: this.swapGasCost,
      }
    } else {
      // redeem
      const out = this.convertToAssets(inp)
      if (out > this.totalAssets()) {
        throw new LowLiquidityError(this.uniqueID(), 'Not enough assets')
      }
      return {
        out: Number(out),
        gasSpent: this.swapGasCost,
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
      return {
        inp: Number(this.convertToAssets(out)),
        gasSpent: this.swapGasCost,
      }
    } else {
      // withdraw
      if (out > this.totalSupply()) {
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent: this.swapGasCost,
        }
      }
      return {
        inp: Number(this.convertToShares(out)),
        gasSpent: this.swapGasCost,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      // buy
      return Number(this.totalSupply()) / Number(this.totalAssets())
    } else {
      // sell
      return Number(this.totalAssets()) / Number(this.totalSupply())
    }
  }
}
