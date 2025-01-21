import type { Address, Hex } from 'viem'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType, RPool, type RToken } from '../../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  public forcedBasketMode: boolean

  public readonly collateral: Map<Address, boolean>
  public readonly weights: Map<Address, bigint>
  public readonly prices: Map<Address, number>
  public readonly feedIds: Map<Address, Hex>
  public readonly assets: Address[]

  private readonly lowerPegOffset = 0.002e18
  private readonly upperPegOffset = 0.02e18

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    forcedBasketMode: boolean,
  ) {
    super(address, token0, token1, fee, reserve0, -1n, 0, 150_000)
    this.forcedBasketMode = forcedBasketMode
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

  public addRegisteredAsset = (asset: Address, feedId: Hex) => {
    if (!this.prices.has(asset)) {
      this.feedIds.set(asset, feedId)
      this.prices.set(asset, 0)
      this.assets.push(asset)
    }
  }

  public updateFactoryPrices = (asset: Address, price: number) => {
    if (this.prices.has(asset)) {
      this.prices.set(asset, price)
    }
  }

  public updateFactoryWeights = (asset: Address, weight: bigint) => {
    this.weights.set(asset, weight)
  }

  public updateFactoryCollateral = (asset: Address, collateral: boolean) => {
    this.collateral.set(asset, collateral)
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
    if (!this.isBasketModeEnabled(true)) {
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
    if (direction) return this._calcInByOutBasketMode(amountOut, true)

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
    if (!this.isBasketModeEnabled(false)) {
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
    if (direction) return this._calcOutByInBasketMode(amountIn, true)

    const res = this._calcOutByInBasketMode(amountIn, false)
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

  private _calcInByOutBasketMode(amount: number, _direction: boolean) {
    const asset = this.token0.address as Address
    const weights = this.getWeights(false, true)
    const rIndex = this.lookupRegistrationIndex(asset)

    if (rIndex === undefined) throw new Error('Asset not registered')

    const refAssetWeight = Number(weights[rIndex])

    if (!refAssetWeight || refAssetWeight === 0) {
      throw new Error('Asset has 0 weight')
    }

    const decimals = this.token0.decimals
    let refAmount = this.changeDecimals(amount, decimals, 18)
    refAmount = (refAmount * 1e18) / refAssetWeight

    let honeyToMint = 0
    const assets = this.assets

    for (let i = 0; i < assets.length; i++) {
      let adjustedAmount = (refAmount * Number(weights[i])!) / 1e18

      if (_direction) {
        adjustedAmount = this.convertToAssets(
          adjustedAmount,
          this.token0.decimals,
          this.token1.decimals,
        )
      } else {
        adjustedAmount = this.convertToAssets(
          adjustedAmount,
          this.token1.decimals,
          this.token0.decimals,
        )
      }

      honeyToMint += this.applyFee(adjustedAmount)
    }

    return {
      inp: honeyToMint,
      gasSpent: this.swapGasCost,
    }
  }

  private _calcOutByInBasketMode(amount: number, direction: boolean) {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        out: Math.floor(amount * (1 - this.fee)),
        gasSpent: this.swapGasCost,
      }
    } else {
      const weights = this.getWeights(false, true)
      const assets = this.assets

      let honeyToRedeem = 0
      for (let i = 0; i < assets.length; i++) {
        let adjustedAmount = (amount * Number(weights[i])!) / 1e18

        if (direction) {
          adjustedAmount = this.convertToAssets(
            adjustedAmount,
            this.token0.decimals,
            this.token1.decimals,
          )
        } else {
          adjustedAmount = this.convertToAssets(
            adjustedAmount,
            this.token1.decimals,
            this.token0.decimals,
          )
        }

        honeyToRedeem += Math.floor(adjustedAmount * (1 - this.fee))
      }

      return {
        out: honeyToRedeem,
        gasSpent: this.swapGasCost,
      }
    }
  }

  private isBasketModeEnabled(isMint: boolean) {
    if (this.forcedBasketMode) return true

    const assets = this.assets
    const cMap = this.collateral

    for (let i = 0; i < assets.length; i++) {
      const isPegged = this.isPegged(assets[i]!)
      if (isMint) {
        const badCollateral = !cMap.get(assets[i]!)
        if (isPegged && !badCollateral) return false
      } else if (!isPegged) return true
    }
    return false
  }

  private isPegged(_asset: Address) {
    const priceMap = this.prices
    const price = priceMap.get(_asset)
    if (!priceMap.has(_asset) || !price) return false

    const lowerPeg = this.lowerPegOffset
    const upperPeg = this.upperPegOffset
    return 1e18 - lowerPeg <= price && price <= 1e18 + upperPeg
  }

  private lookupRegistrationIndex(_asset: Address) {
    const assets = this.assets
    for (let i = 0; i < assets.length; i++) {
      if (assets[i] === _asset) return i
    }
    return undefined
  }

  private getWeights(
    _filterBadCollaterals: boolean,
    _filterPausedCollateral: boolean,
  ): bigint[] {
    const weights = this.weights.values()
    return Array.from(weights)
  }

  private applyFee(amount: number): number {
    return Math.floor(amount * (1 - this.fee))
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

  private changeDecimals(amount: number, from: number, to: number): number {
    if (from === to) {
      return amount
    }
    if (from > to) {
      return amount / 10 ** (from - to)
    } else {
      return amount * 10 ** (to - from)
    }
  }

  private convertToAssets(
    shares: number,
    vaultDecimals: number,
    assetDecimals: number,
  ): number {
    let exponent: number
    if (vaultDecimals >= assetDecimals) {
      exponent = vaultDecimals - assetDecimals
      return shares / 10 ** exponent
    } else {
      exponent = assetDecimals - vaultDecimals
      return shares * 10 ** exponent
    }
  }
}
