import type { Address } from 'viem'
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
  public readonly registeredAssets: Address[]
  public lowerPegOffset = 0.002e18
  public upperPegOffset = 0.02e18
  public assetCollateralMap: Map<`0x${string}`, boolean>
  public assetPriceMap: Map<Address, { price: number; weight: bigint }>

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    assets: Address[],
    assetCollateralMap: Map<`0x${string}`, boolean>,
    assetPriceMap: Map<Address, { price: number; weight: bigint }>,
    forcedBasketMode: boolean,
  ) {
    super(address, token0, token1, fee, -1n, -1n, 0, 150_000)
    this.forcedBasketMode = forcedBasketMode
    this.assetCollateralMap = assetCollateralMap || new Map()
    this.assetPriceMap = assetPriceMap || new Map()
    this.registeredAssets = assets
    this.reserve0 = reserve0
    this.reserve1 = -1n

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

        const refAssetWeight = weights[rIndex]

        if (!refAssetWeight || refAssetWeight === 0) {
          throw new Error('Asset has 0 weight')
        }

        const decimals = 6
        let refAmount = this.changeDecimals(amount, decimals, 18)
        refAmount = (refAmount * 1e18) / refAssetWeight

        let honeyToMint = 0
        for (let i = 0; i < this.registeredAssets.length; i++) {
          amount = (refAmount * weights[i]!) / 1e18
          amount = this.convertToAssets(amount)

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

  private isBasketModeEnabled(isMint: boolean) {
    if (this.forcedBasketMode) return true

    for (let i = 0; i < this.registeredAssets.length; i++) {
      const isPegged = this.isPegged(this.registeredAssets[i]!)
      if (isMint) {
        const badCollateral = !this.assetCollateralMap.get(
          this.registeredAssets[i]!,
        )
        if (isPegged && !badCollateral) return false
      } else if (!isPegged) return true
    }
    return false
  }

  private isPegged(_asset: Address) {
    const price = this.assetPriceMap.get(_asset)?.price
    if (!this.assetPriceMap.has(_asset) || !price) return false

    const lowerPeg = this.lowerPegOffset
    const upperPeg = this.upperPegOffset
    return 1e18 - lowerPeg <= price && price <= 1e18 + upperPeg
  }

  private lookupRegistrationIndex(_asset: Address) {
    for (let i = 0; i < this.registeredAssets.length; i++) {
      if (this.registeredAssets[i] === _asset) return i
    }
    return undefined
  }

  private getWeights(
    _filterBadCollaterals: boolean,
    _filterPausedCollateral: boolean,
  ): number[] {
    return this.registeredAssets.map(() => 0)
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

  private convertToAssets(shares: number): number {
    const vaultDecimals = 18
    const assetDecimals = 6
    let exponent: number

    if (vaultDecimals >= assetDecimals) {
      exponent = vaultDecimals - assetDecimals
      // biome-ignore lint/style/useExponentiationOperator: <explanation>
      return shares / Math.pow(10, exponent)
    } else {
      exponent = assetDecimals - vaultDecimals
      // biome-ignore lint/style/useExponentiationOperator: <explanation>
      return shares * Math.pow(10, exponent)
    }
  }
}
