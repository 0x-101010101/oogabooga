import { type Address, getAddress, isAddressEqual } from 'viem'
import LowLiquidityError from '../../../error/LowLiquidityError'
import {
  BasketModeError,
  GlobalCapError,
  RelativeCapError,
} from '../../../router'
import { routeGasEstimates } from '../../../router/gas-helpers/gas-helper-config'
import { InsufficientAssetsErrorError } from '../../../router/pool-codes/honeyswap'
import { RPool } from '../../RPool'
import { PoolType, type RToken } from '../../types'

export enum RateType {
  MINT = 'MINT',
  REDEEM = 'REDEEM',
}

export type InvariantState = {
  totalShares: bigint
  expectedAssetsFromTotalShares: bigint
  actualAssetBalanceAtCustodyOrVault: bigint
  vaultSharesOfFactory: bigint
  collectedAssetFeesShares: bigint
}

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  public isBasketModeMint: boolean
  public isBasketModeRedeem: boolean
  public cappedGlobalMint: boolean
  public cappedGlobalRedeem: boolean
  public cappedRelative: boolean
  public hasSufficientAssets: boolean
  public totalShares: bigint
  public expectedAssetsFromTotalShares: bigint
  public actualAssetBalanceAtCustodyOrVault: bigint
  public vaultSharesOfFactory: bigint
  public collectedAssetFeesShares: bigint
  public assetRelativeCaps: Record<
    string,
    {
      relativeCap: bigint
      refCollateral: Address
      balance: bigint
      refBalance: bigint
    }
  > = {}

  public mintFee: number
  public redeemFee: number

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    mintFee: number,
    redeemFee: number,
    reserve0: bigint,
    isBasketModeMint: boolean,
    isBasketModeRedeem: boolean,
    cappedGlobalMint: boolean,
    cappedGlobalRedeem: boolean,
    cappedRelative: boolean,
    totalShares: bigint,
    expectedAssetsFromTotalShares: bigint,
    actualAssetBalanceAtCustodyOrVault: bigint,
    vaultSharesOfFactory: bigint,
    collectedAssetFeesShares: bigint,
    assetRelativeCaps: Record<
      string,
      {
        relativeCap: bigint
        refCollateral: Address
        balance: bigint
        refBalance: bigint
      }
    >,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      reserve0,
      reserve0,
      0,
      routeGasEstimates.HONEY_V2_MINT,
      routeGasEstimates.HONEY_V2_REDEEM,
    )
    this.isBasketModeMint = isBasketModeMint
    this.isBasketModeRedeem = isBasketModeRedeem
    this.cappedGlobalMint = cappedGlobalMint
    this.cappedGlobalRedeem = cappedGlobalRedeem
    this.cappedRelative = cappedRelative

    this.mintFee = mintFee
    this.redeemFee = redeemFee
    this.assetRelativeCaps = assetRelativeCaps
    this.totalShares = totalShares
    this.expectedAssetsFromTotalShares = expectedAssetsFromTotalShares
    this.actualAssetBalanceAtCustodyOrVault = actualAssetBalanceAtCustodyOrVault
    this.vaultSharesOfFactory = vaultSharesOfFactory
    this.collectedAssetFeesShares = collectedAssetFeesShares
    this.hasSufficientAssets = this.computeHasSufficientAssets()
  }

  private computeHasSufficientAssets(): boolean {
    const okSolvency =
      this.expectedAssetsFromTotalShares <=
      this.actualAssetBalanceAtCustodyOrVault

    const okFeeSafety =
      this.vaultSharesOfFactory >= this.collectedAssetFeesShares
    return okSolvency && okFeeSafety
  }

  updateAssetReserves(assetReserve: bigint): void {
    this.reserve0 = assetReserve
    this.reserve1 = assetReserve
  }

  addAssetReserves(assetReserveDelta: bigint): boolean {
    if (this.reserve0 + assetReserveDelta < 0n) return false
    this.reserve0 += assetReserveDelta
    this.reserve1 = this.reserve0
    return true
  }

  public updateRate(rate: number, rateType: RateType): void {
    if (rateType === RateType.MINT) this.mintFee = rate
    this.redeemFee = rate
  }

  public updateBasketModeMint(isBasketMode: boolean): void {
    this.isBasketModeMint = isBasketMode
  }

  public updateBasketModeRedeem(isBasketMode: boolean): void {
    this.isBasketModeRedeem = isBasketMode
  }

  public updateRelativeCap(cappedRelative: boolean): void {
    this.cappedRelative = cappedRelative
  }

  public updateGlobalCapMint(cappedGlobalMint: boolean): void {
    this.cappedGlobalMint = cappedGlobalMint
  }

  public updateGlobalCapRedeem(cappedGlobalRedeem: boolean): void {
    this.cappedGlobalRedeem = cappedGlobalRedeem
  }

  public isCappedRelative(amount: bigint) {
    const vaultRelativeCapStates = Object.entries(this.assetRelativeCaps)

    if (
      isAddressEqual(
        getAddress(this.token0.address),
        getAddress(Object.values(this.assetRelativeCaps)[0]?.refCollateral!),
      )
    ) {
      for (const [asset, state] of vaultRelativeCapStates) {
        const refCollateral = state.refCollateral as Address

        if (asset === this.token0.address) {
          continue
        }
        if (isAddressEqual(getAddress(asset), getAddress(refCollateral))) {
          continue
        }

        const balance = state.balance
        const refBalance = state.refBalance

        if (refBalance === BigInt(0)) {
          if (balance === BigInt(0)) continue
          return false
        }

        const weight = (balance * BigInt(1e18)) / (refBalance - amount)
        if (!(weight <= state.relativeCap)) return false
      }
    }
    return true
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
    return Math.floor(out)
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
    if (direction && this.isBasketModeMint) {
      throw new BasketModeError(
        this.uniqueID(),
        `HoneySwap V2: Basket Mode Not Supported (Mint)`,
      )
    }

    if (!direction && this.isBasketModeRedeem) {
      throw new BasketModeError(
        this.uniqueID(),
        `HoneySwap V2: Basket Mode Not Supported (Redeem)`,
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

  private checkGlobalCap = (direction: boolean) => {
    if (direction && !this.cappedGlobalMint) {
      throw new GlobalCapError(
        this.uniqueID(),
        `HoneySwap V2: Global Cap exceeded (Mint)`,
      )
    }

    if (!direction && !this.cappedGlobalRedeem) {
      throw new GlobalCapError(
        this.uniqueID(),
        `HoneySwap V2: Global Cap exceeded (Redeem)`,
      )
    }
  }

  private checkRelativeCap = (isCappedRelative: boolean) => {
    if (!isCappedRelative) {
      throw new RelativeCapError(
        this.uniqueID(),
        `HoneySwap V2: Relative Cap exceeded (Redeem)`,
      )
    }
  }

  private checkSufficientAssets = () => {
    if (!this.computeHasSufficientAssets()) {
      throw new InsufficientAssetsErrorError(
        this.uniqueID(),
        `HoneySwap V2: inSufficientAssets`,
      )
    }
  }

  private checkBasketModeAndCaps = (direction: boolean, amount: bigint) => {
    this.checkBasketMode(direction)
    this.checkGlobalCap(direction)
    this.checkSufficientAssets()
    if (!direction) {
      const isCappedRelative = this.isCappedRelative(amount)
      this.checkRelativeCap(isCappedRelative)
    }
  }

  private applyFee(
    amount: number,
    direction: boolean,
    isAmountIn: boolean,
  ): number {
    if (isAmountIn) {
      return Math.floor(
        amount * (1 - (direction ? this.mintFee : this.redeemFee)),
      )
    }
    return Math.floor(
      amount / (1 - (direction ? this.mintFee : this.redeemFee)),
    )
  }

  private calcCommon(amount: number, direction: boolean, isAmountIn: boolean) {
    if (this.token0.decimals === this.token1.decimals) {
      this.checkBasketModeAndCaps(direction, BigInt(amount))
      return {
        value: isAmountIn
          ? this.applyFee(amount, direction, true)
          : this.applyFee(amount, direction, false),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    const exponent = direction
      ? isAmountIn
        ? this.token1.decimals - this.token0.decimals
        : this.token0.decimals - this.token1.decimals
      : isAmountIn
        ? this.token0.decimals - this.token1.decimals
        : this.token1.decimals - this.token0.decimals

    const value = Math.floor(amount * 10 ** exponent)
    const returnValue = isAmountIn
      ? this.applyFee(value, direction, true)
      : this.applyFee(value, direction, false)

    this.checkBasketModeAndCaps(direction, BigInt(value))

    return {
      value: returnValue,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcOutByInWithoutFee(amountIn: bigint, direction: boolean) {
    const exponent = BigInt(
      direction
        ? this.token1.decimals - this.token0.decimals
        : this.token0.decimals - this.token1.decimals,
    )
    return exponent > 0n
      ? amountIn * 10n ** exponent
      : amountIn / 10n ** -exponent
  }

  private hasInsufficientLiquidity(amount: number): boolean {
    return this.reserve0 < BigInt(Math.round(amount))
  }

  override poolType(): PoolType {
    return PoolType.Stablecoin
  }

  override uniqueID(): string {
    return `HSV2:${this.address}-${this.token0.address}-${this.token1.address}`
  }
}
