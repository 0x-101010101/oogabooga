import type { Address, Hex } from 'viem'
import BasketModeError from '../../../error/BasketModeError'
import LowLiquidityError from '../../../error/LowLiquidityError'
import { PoolType, RPool, type RToken } from '../../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  public forcedBasketMode: boolean
  public basketModeMint: boolean
  public basketModeRedeem: boolean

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
    super(address, token0, token1, fee, -1n, -1n, 0, 150_000)
    this.forcedBasketMode = forcedBasketMode
    this.reserve0 = reserve0
    this.reserve1 = -1n

    this.assets = []
    this.collateral = new Map()
    this.weights = new Map()
    this.prices = new Map()
    this.feedIds = new Map()

    if (this.forcedBasketMode) {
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
      if (!this.isBasketModeEnabled(true)) {
        return {
          value: isAmountIn
            ? this.applyFee(amount)
            : Math.floor(amount / (1 - this.fee)),
          gasSpent: this.swapGasCost,
        }
      } else {
        const asset = this.token0.address as Address
        const weights = this.getWeights(false, true)
        const rIndex = this.lookupRegistrationIndex(asset)

        if (!rIndex) throw new Error('Asset not registered')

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
          amount = (refAmount * Number(weights[i])!) / 1e18
          amount = this.convertToAssets(
            amount,
            this.token0.decimals,
            this.token1.decimals,
          )
          honeyToMint += isAmountIn
            ? this.applyFee(amount)
            : Math.floor(amount / (1 - this.fee))
        }
        return {
          value: honeyToMint,
          gasSpent: this.swapGasCost,
        }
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

  private redeem(amount: number, direction: boolean, isAmountIn: boolean) {
    if (this.token0.decimals === this.token1.decimals) {
      if (!this.isBasketModeEnabled(false)) {
        return {
          value: isAmountIn
            ? this.applyFee(amount)
            : Math.floor(amount / (1 - this.fee)),
          gasSpent: this.swapGasCost,
        }
      } else {
        const weights = this.getWeights(false, true)
        const assets = this.assets

        let honeyToRedeem = 0
        for (let i = 0; i < assets.length; i++) {
          amount = (amount * Number(weights[i])!) / 1e18
          honeyToRedeem += isAmountIn
            ? this.applyFee(amount)
            : Math.floor(amount / (1 - this.fee))
        }
        return {
          value: honeyToRedeem,
          gasSpent: this.swapGasCost,
        }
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
    if (this.weights.has(asset)) {
      this.weights.set(asset, weight)
    }
  }

  public updateFactoryCollateral = (asset: Address, collateral: boolean) => {
    if (this.collateral.has(asset)) {
      this.collateral.set(asset, collateral)
    }
  }
}
