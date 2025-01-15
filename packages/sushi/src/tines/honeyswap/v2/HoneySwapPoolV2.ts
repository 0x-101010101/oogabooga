import type { Address } from 'viem'
import BasketModeError from '../../../error/BasketModeError'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType, RPool, type RToken } from '../../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  public forcedBasketMode: string
  public basketModeMint: boolean
  public basketModeRedeem: boolean

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    forcedBasketMode: 'true' | 'false',
  ) {
    super(address, token0, token1, fee, -1n, -1n, 0, 150_000)
    this.forcedBasketMode = forcedBasketMode
    this.reserve0 = reserve0
    this.reserve1 = -1n

    if (this.forcedBasketMode === 'true') {
      this.basketModeMint = true
      this.basketModeRedeem = true
    } else {
      this.basketModeMint = false
      this.basketModeRedeem = false
    }
  }

  updateAssetReserves(assetReserve: bigint): void {
    this.reserve0 = assetReserve
  }

  addAssetReserves(assetReserveDelta: bigint): boolean {
    if (this.reserve0 + assetReserveDelta < 0n) return false

    this.reserve0 += assetReserveDelta
    return true
  }

  public updateForcedBasketMode(forcedBasketMode: 'true' | 'false'): void {
    this.forcedBasketMode = forcedBasketMode
  }

  public updateBasketModeMint(isBasketMode: boolean): void {
    if (this.forcedBasketMode === 'true') this.basketModeMint = true
    this.basketModeMint = isBasketMode
  }

  public updateBasketModeRedeem(isBasketMode: boolean): void {
    if (this.forcedBasketMode === 'true') this.basketModeMint = true
    this.basketModeMint = isBasketMode
  }

  override calcInByOut(amountOut: number, direction: boolean) {
    if (direction) return this._calcInByOut(amountOut, true)
    this.checkLiquidity(amountOut)
    return this._calcInByOut(amountOut, false)
  }

  override calcOutByIn(amountIn: number, direction: boolean) {
    if (direction) return this._calcOutByIn(amountIn, true)
    const res = this._calcOutByIn(amountIn, false)
    this.checkLiquidity(res.out)
    return res
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const out = this._calcOutByIn(amountIn, direction).out
    return Math.floor(out) // rounding of output
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals
    return 10 ** exponent
  }

  private _calcOutByIn(amountIn: number, direction: boolean) {
    const result = this.calcCommon(amountIn, direction, true)
    return { out: result.value, gasSpent: result.gasSpent }
  }

  private _calcInByOut(amountOut: number, direction: boolean) {
    const result = this.calcCommon(amountOut, direction, false)
    return { inp: result.value, gasSpent: result.gasSpent }
  }

  private checkBasketMode(direction: boolean): void {
    if (
      (direction && this.basketModeMint) ||
      (!direction && this.basketModeRedeem)
    ) {
      throw new BasketModeError(
        this.uniqueID(),
        `HoneySwap V2: Basket Mode Not Supported (${direction ? 'Mint' : 'Redeem'})`,
      )
    }
  }

  private checkLiquidity(amountIn: number) {
    if (this.hasInsufficientLiquidity(amountIn)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `InsufficientAssetReserves in:${amountIn} < res:${this.reserve0}`,
      )
    }
  }

  private applyFee(amount: number): number {
    return Math.floor(amount * (1 - this.fee))
  }

  private calcCommon(amount: number, direction: boolean, isAmountIn: boolean) {
    if (this.token0.decimals === this.token1.decimals) {
      this.checkBasketMode(direction)

      return {
        value: isAmountIn
          ? this.applyFee(amount)
          : Math.floor(amount / (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    }

    const exponent = direction
      ? isAmountIn
        ? this.token1.decimals - this.token0.decimals
        : this.token0.decimals - this.token1.decimals
      : isAmountIn
        ? this.token0.decimals - this.token1.decimals
        : this.token1.decimals - this.token0.decimals

    this.checkBasketMode(direction)

    const value = amount * 10 ** exponent
    const returnValue = isAmountIn
      ? this.applyFee(value)
      : Math.floor(value / (1 - this.fee))

    return { value: returnValue, gasSpent: this.swapGasCost }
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
