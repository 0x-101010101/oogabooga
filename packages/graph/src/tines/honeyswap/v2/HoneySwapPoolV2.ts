import { type Address, getAddress, isAddressEqual } from 'viem'
import LowLiquidityError from '../../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../../router/gas-helpers/gas-helper-config.js'
import {
  BasketModeError,
  GlobalCapError,
  RelativeCapError,
} from '../../../router/index.js'
import { PoolTypeIndex } from '../../../router/PoolTypeIndex.js'
import { InsufficientAssetsErrorError } from '../../../router/pool-codes/honeyswap/index.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../../../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../../../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../../serializer/types.js'
import { RPool } from '../../RPool.js'
import { PoolType } from '../../types.js'

export enum RateType {
  MINT = 'MINT',
  REDEEM = 'REDEEM',
}

export type AssetRelativeCap = {
  relativeCap: bigint
  refCollateral: Address
  balance: bigint
  refBalance: bigint
}

const honeySwapV2Schema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  mintFee: { type: 'uint24_univ2' },
  redeemFee: { type: 'uint24_univ2' },
  reserve0: { type: 'bigUInt' },
  isBasketModeMint: { type: 'uint8' },
  isBasketModeRedeem: { type: 'uint8' },
  cappedGlobalMint: { type: 'uint8' },
  cappedGlobalRedeem: { type: 'uint8' },
  cappedRelative: { type: 'uint8' },
  totalShares: { type: 'bigUInt' },
  totalAssets: { type: 'bigUInt' },
  vaultShares: { type: 'bigUInt' },
  vaultTotalAssets: { type: 'bigUInt' },
  polFeeCollectorFeeRate: { type: 'bigUInt' },
  collectedAssetFeesShares: { type: 'bigUInt' },
} as const)

export type HoneySwapRPoolV2Config = InferConfigFromSchema<
  typeof honeySwapV2Schema
> & {
  assetRelativeCaps: Record<string, AssetRelativeCap>
}

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.HoneySwapV2,
    fields: honeySwapV2Schema,
  }

  public ONE = 1000000000000000000n
  public isBasketModeMint: boolean
  public isBasketModeRedeem: boolean
  public cappedGlobalMint: boolean
  public cappedGlobalRedeem: boolean
  public cappedRelative: boolean
  public totalShares: bigint
  public totalAssets: bigint
  public vaultShares: bigint
  public vaultTotalAssets: bigint
  public collectedAssetFeesShares: bigint
  public polFeeCollectorFeeRate: bigint
  public assetRelativeCaps: Record<string, AssetRelativeCap> = {}

  public mintFee: number
  public redeemFee: number

  constructor(public cfg: HoneySwapRPoolV2Config) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      cfg.reserve0,
      0,
      routeGasEstimates.HONEY_V2_MINT,
      routeGasEstimates.HONEY_V2_REDEEM,
    )
    this.isBasketModeMint = cfg.isBasketModeMint === 1
    this.isBasketModeRedeem = cfg.isBasketModeRedeem === 1
    this.cappedGlobalMint = cfg.cappedGlobalMint === 1
    this.cappedGlobalRedeem = cfg.cappedGlobalRedeem === 1
    this.cappedRelative = cfg.cappedRelative === 1
    this.polFeeCollectorFeeRate = cfg.polFeeCollectorFeeRate
    this.mintFee = cfg.mintFee
    this.redeemFee = cfg.redeemFee
    this.assetRelativeCaps = cfg.assetRelativeCaps
    this.totalShares = cfg.totalShares
    this.vaultTotalAssets = cfg.vaultTotalAssets
    this.totalAssets = cfg.totalAssets
    this.vaultShares = cfg.vaultShares
    this.collectedAssetFeesShares = cfg.collectedAssetFeesShares
  }

  readonly serializationSchema = HoneySwapRPoolV2.schema

  getSerializableValues(): InferConfigFromSchema<typeof honeySwapV2Schema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      mintFee: this.mintFee,
      redeemFee: this.redeemFee,
      reserve0: this.reserve0,
      isBasketModeMint: this.isBasketModeMint ? 1 : 0,
      isBasketModeRedeem: this.isBasketModeRedeem ? 1 : 0,
      cappedGlobalMint: this.cappedGlobalMint ? 1 : 0,
      cappedGlobalRedeem: this.cappedGlobalRedeem ? 1 : 0,
      cappedRelative: this.cappedRelative ? 1 : 0,
      totalShares: this.totalShares,
      totalAssets: this.totalAssets,
      vaultShares: this.vaultShares,
      vaultTotalAssets: this.vaultTotalAssets,
      polFeeCollectorFeeRate: this.polFeeCollectorFeeRate,
      collectedAssetFeesShares: this.collectedAssetFeesShares,
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Handle assetRelativeCaps object manually (matching existing format)
    const capEntries = Object.entries(this.assetRelativeCaps)
    ctx.stream.uint16(capEntries.length)
    for (const [assetAddress, cap] of capEntries) {
      ctx.stream.str16(assetAddress)
      ctx.stream.uint16(4) // 4 key-value pairs: relativeCap, refCollateral, balance, refBalance
      ctx.stream.str16('relativeCap')
      ctx.stream.bigInt(cap.relativeCap)
      ctx.stream.str16('refCollateral')
      ctx.stream.address(cap.refCollateral)
      ctx.stream.str16('balance')
      ctx.stream.bigInt(cap.balance)
      ctx.stream.str16('refBalance')
      ctx.stream.bigInt(cap.refBalance)
    }
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(
      ctx,
      honeySwapV2Schema,
    ) as HoneySwapRPoolV2Config

    // Handle assetRelativeCaps object manually (matching existing format)
    const numMappings = ctx.stream.uint16()
    const assetRelativeCaps: Record<string, AssetRelativeCap> = {}
    for (let i = 0; i < numMappings; ++i) {
      const mapKey = ctx.stream.str16()
      const numKeyValuePairs = ctx.stream.uint16()
      const cap: Partial<AssetRelativeCap> = {}
      for (let j = 0; j < numKeyValuePairs; ++j) {
        const key = ctx.stream.str16()
        const value = j === 1 ? ctx.stream.address() : ctx.stream.bigInt()
        if (key === 'relativeCap') cap.relativeCap = value as bigint
        else if (key === 'refCollateral') cap.refCollateral = value as Address
        else if (key === 'balance') cap.balance = value as bigint
        else if (key === 'refBalance') cap.refBalance = value as bigint
      }
      assetRelativeCaps[mapKey] = cap as AssetRelativeCap
    }
    cfg.assetRelativeCaps = assetRelativeCaps

    return new HoneySwapRPoolV2(cfg)
  }

  public toRateFromParsed(parsed: number): bigint {
    if (!(parsed >= 0 && parsed <= 1)) {
      throw new Error('Parsed conversion must be in [0, 1]')
    }
    const scaled = Math.round(parsed * 1e18)
    return 10n ** 18n - BigInt(scaled)
  }

  updateAssetReserves(assetReserve: bigint): void {
    this.reserve0 = assetReserve
    this.reserve1 = assetReserve
    this.cfg.reserve0 = assetReserve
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
    const honeyToken = getAddress(this.token0.address)
    const honeyPoolAssetCapInfo = this.assetRelativeCaps[honeyToken]

    if (
      !honeyPoolAssetCapInfo ||
      !isAddressEqual(honeyPoolAssetCapInfo.refCollateral, honeyToken)
    ) {
      return true
    }

    for (const [asset, state] of Object.entries(this.assetRelativeCaps)) {
      const assetAddress = getAddress(asset)
      const refCollateralAddress = getAddress(state.refCollateral)

      if (
        isAddressEqual(assetAddress, honeyToken) ||
        isAddressEqual(assetAddress, refCollateralAddress)
      ) {
        continue
      }

      const { balance, refBalance } = state

      if (refBalance === BigInt(0)) {
        if (balance === BigInt(0)) continue
        return false
      }

      const weight = (balance * BigInt(1e18)) / (refBalance - amount)
      if (weight > state.relativeCap) {
        return false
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

  private checkBasketModeAndCaps = (direction: boolean, amount: bigint) => {
    this.checkBasketMode(direction)
    this.checkGlobalCap(direction)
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

  public getHoneyMintedFromShares(shares: bigint) {
    const honeyAmount =
      (shares * this.toRateFromParsed(this.mintFee)) / 10n ** 18n
    const feeShares = shares - honeyAmount
    const polFeeCollectorFeeShares =
      (feeShares * this.polFeeCollectorFeeRate) / 10n ** 18n
    const feeReceiverFeeShares = feeShares - polFeeCollectorFeeShares
    return { honeyAmount, polFeeCollectorFeeShares, feeReceiverFeeShares }
  }

  public getSharesRedeemedFromHoney(honeyAmount: bigint) {
    const shares =
      (honeyAmount * this.toRateFromParsed(this.redeemFee)) / 10n ** 18n
    const feeShares = honeyAmount - shares
    const polFeeCollectorFeeShares =
      (feeShares * this.polFeeCollectorFeeRate) / 10n ** 18n
    const feeReceiverFeeShares = feeShares - polFeeCollectorFeeShares
    return { shares, polFeeCollectorFeeShares, feeReceiverFeeShares }
  }

  public _totalAssets(): bigint {
    return this.vaultTotalAssets
  }
  public totalSupply(): bigint {
    return this.reserve0
  }
  public convertToShares(assets: bigint): bigint {
    const vaultDecimals = BigInt(this.token1.decimals)
    const assetDecimals = BigInt(this.token0.decimals)

    let exponent = 18n
    if (vaultDecimals >= assetDecimals) {
      exponent = vaultDecimals - assetDecimals
      return assets * 10n ** exponent
    }
    exponent = assetDecimals - vaultDecimals
    return assets / 10n ** exponent
  }

  public convertToAssets(shares: bigint): bigint {
    const vaultDecimals = BigInt(this.token1.decimals)
    const assetDecimals = BigInt(this.token0.decimals)

    let exponent = 18n
    if (vaultDecimals >= assetDecimals) {
      exponent = vaultDecimals - assetDecimals
      return shares / 10n ** exponent
    }
    exponent = assetDecimals - vaultDecimals
    return shares * 10n ** exponent
  }

  private calcCommon(amount: number, direction: boolean, isAmountIn: boolean) {
    const amountBi = BigInt(Math.floor(amount))
    if (this.token0.decimals === this.token1.decimals) {
      const value = isAmountIn
        ? this.applyFee(amount, direction, true)
        : this.applyFee(amount, direction, false)

      this.checkBasketModeAndCaps(direction, amountBi)
      this.checkInvariants(direction, amountBi)
      return {
        value: value,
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
    this.checkInvariants(direction, amountBi)
    return {
      value: returnValue,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  private checkInvariants(direction: boolean, amount: bigint) {
    if (direction) {
      this.checkInvariantsMint(amount)
    } else {
      this.checkInvariantsMintRedeem(amount)
    }
  }

  private getAddedCollectedFee(direction: boolean) {
    return (
      this.ONE -
      this.toRateFromParsed(direction ? this.mintFee : this.redeemFee)
    )
  }

  private checkInvariantsMint(amount: bigint) {
    const { honeyAmount, feeReceiverFeeShares } = this.getHoneyMintedFromShares(
      this.convertToShares(amount),
    )
    const newAssetAmount =
      this.convertToAssets(honeyAmount) - feeReceiverFeeShares
    const shareAmount = this.convertToShares(amount)

    const totalSharesAfter = this.totalShares + shareAmount
    const totalAssetsAfter = this.vaultTotalAssets + newAssetAmount
    const vaultSharesAfter = this.vaultShares + shareAmount
    const collectedAssetFeesSharesAfter =
      this.collectedAssetFeesShares + this.getAddedCollectedFee(true)

    if (this.convertToAssets(totalSharesAfter) > totalAssetsAfter) {
      throw new InsufficientAssetsErrorError(
        this.uniqueID(),
        `HoneySwap V2: inSufficientAssets`,
      )
    }

    if (vaultSharesAfter < collectedAssetFeesSharesAfter) {
      throw new InsufficientAssetsErrorError(
        this.uniqueID(),
        `HoneySwap V2: inSufficientAssets`,
      )
    }
  }

  private checkInvariantsMintRedeem(amount: bigint) {
    const { shares: honeyAmount, feeReceiverFeeShares } =
      this.getSharesRedeemedFromHoney(this.convertToAssets(amount))
    const newAssetAmount = this.convertToAssets(amount) - feeReceiverFeeShares
    const shareAmount = this.convertToShares(honeyAmount)

    const totalSharesAfter = this.totalShares - shareAmount
    const totalAssetsAfter = this.vaultTotalAssets - newAssetAmount
    const vaultSharesAfter = this.vaultShares - shareAmount
    const collectedAssetFeesSharesAfter =
      this.collectedAssetFeesShares + this.getAddedCollectedFee(false)

    if (this.convertToAssets(totalSharesAfter) > totalAssetsAfter) {
      throw new InsufficientAssetsErrorError(
        this.uniqueID(),
        `HoneySwap V2: inSufficientAssets`,
      )
    }

    if (vaultSharesAfter < collectedAssetFeesSharesAfter) {
      throw new InsufficientAssetsErrorError(
        this.uniqueID(),
        `HoneySwap V2: inSufficientAssets`,
      )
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
