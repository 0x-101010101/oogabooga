import type { Address, Hex } from 'viem'
import BasketModeError from '../../../error/BasketModeError'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType, RPool, type RToken } from '../../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  public forcedBasketMode: boolean
  public isBasketModeMint: boolean
  public isBasketModeRedeem: boolean

  public readonly collateral: Map<Address, boolean>
  public readonly weights: Map<Address, bigint>
  public readonly prices: Map<Address, number>
  public readonly feedIds: Map<Address, Hex>
  public readonly assets: Address[]

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    forcedBasketMode: boolean,
    isBasketModeMint: boolean,
    isBasketModeRedeem: boolean,
  ) {
    super(address, token0, token1, fee, -1n, -1n, 0, 150_000)
    this.forcedBasketMode = forcedBasketMode
    this.isBasketModeMint = isBasketModeMint
    this.isBasketModeRedeem = isBasketModeRedeem
    this.reserve0 = reserve0
    this.reserve1 = -1n

    this.assets = []
    this.collateral = new Map()
    this.weights = new Map()
    this.prices = new Map()
    this.feedIds = new Map()
  }

  updateAssetReserves(assetReserve: bigint): void {
    this.reserve0 = assetReserve
  }

  addAssetReserves(assetReserveDelta: bigint): boolean {
    if (this.reserve0 + assetReserveDelta < 0n) return false

    this.reserve0 += assetReserveDelta
    return true
  }

  public updateForcedBasketMode(forcedBasketMode: boolean): void {
    this.forcedBasketMode = forcedBasketMode
  }

  public updateBasketModeMint(isBasketModeMint: boolean): void {
    if (this.forcedBasketMode) this.isBasketModeMint = true
    this.isBasketModeMint = isBasketModeMint
  }

  public updateBasketModeRedeem(isBasketModeRedeem: boolean): void {
    if (this.forcedBasketMode) this.isBasketModeRedeem = true
    this.isBasketModeMint = isBasketModeRedeem
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const out = this._calcOutByIn(amountIn, direction).out
    return Math.floor(out) // rounding of output
  }

  public calcCurrentPriceWithoutFee(direction: boolean): number {
    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals
    return 10 ** exponent
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.isBasketModeMint || this.forcedBasketMode) {
      throw new BasketModeError(
        this.uniqueID(),
        `HS: BasketModeError out:${amountOut} < res:${this.reserve0}`,
      )
    }
    if (direction) return this._calcInByOut(amountOut, true)

    // Check reserve
    if (this.hasInsufficientLiquidity(amountOut)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `HS: InsufficientAssetReserves out:${amountOut} < res:${this.reserve0}`,
      )
    }

    return this._calcInByOut(amountOut, false)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.isBasketModeRedeem || this.forcedBasketMode) {
      throw new BasketModeError(
        this.uniqueID(),
        `HS: BasketModeError out:${amountIn} < res:${this.reserve0}`,
      )
    }
    if (direction) return this._calcOutByIn(amountIn, true)

    const res = this._calcOutByIn(amountIn, false)
    if (this.hasInsufficientLiquidity(res.out)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `InsufficientAssetReserves in:${amountIn} < res:${this.reserve0}`,
      )
    }
    return res
  }

  private _calcOutByIn(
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

  private _calcInByOut(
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

  // Currently ensures that the reserve0 is greater than the amount
  private hasInsufficientLiquidity(amount: number): boolean {
    return this.reserve0 < BigInt(Math.round(amount)) * 10n
  }

  override poolType(): PoolType {
    return PoolType.Stablecoin
  }

  override uniqueID(): string {
    return `HSV2:${this.address}-${this.token0.address}-${this.token1.address}`
  }
}
