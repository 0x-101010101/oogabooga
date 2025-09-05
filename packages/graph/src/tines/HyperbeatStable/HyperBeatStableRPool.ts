import { type Address, getAddress } from 'viem'
import { routeGasEstimates } from '../../router'
import { RPool } from '../RPool'
import { PoolType, type RToken } from '../types'
import { HyperBeatError } from './error'

export class HyperBeatUSDTVaultRPool extends RPool {
  public readonly ONE_ETHER = 1000000000000000000n
  public readonly ONE_HUNDRED_PERCENT = 10000n
  public readonly STABLECOIN_RATE = 10n ** 18n

  public mTokenDataAddress: Address
  public dataFeed: Address
  public stable: boolean
  public price: bigint
  public mTokenPrice: bigint
  public vault: Address
  public redemptionVault: Address
  public instantFee: bigint
  public minAmount: bigint
  public instantFeeRedeem: bigint
  public minAmountRedeem: bigint
  public supportsRedeem: boolean

  constructor(
    vault: Address,
    redemptionVault: Address,
    token0: RToken,
    token1: RToken,
    mTokenDataAddress: Address,
    dataFeed: Address,
    stable: boolean,
    price: bigint,
    mTokenPrice: bigint,
    instantFee: bigint,
    instantFeeRedeem: bigint,
    minAmount: bigint,
    minAmountRedeem: bigint,
    supportsRedeem: boolean,
  ) {
    // TODO: Fix gas
    super(
      getAddress(vault),
      token0,
      token1,
      Number(instantFee),
      -1n,
      -1n,
      routeGasEstimates.HYPERBEAT_STABLE_BUY,
      routeGasEstimates.HYPERBEAT_STABLE_SELL,
    )
    this.mTokenDataAddress = mTokenDataAddress
    this.dataFeed = dataFeed
    this.stable = stable
    this.price = price
    this.mTokenPrice = mTokenPrice
    this.vault = vault
    this.redemptionVault = redemptionVault
    this.instantFee = instantFee
    this.minAmount = minAmount
    this.minAmountRedeem = minAmountRedeem
    this.instantFeeRedeem = instantFeeRedeem
    this.supportsRedeem = supportsRedeem
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const amount = BigInt(Math.floor(amountIn))
    this.checkIsValidSwap(direction, amount)

    if (!direction) {
      return {
        out: Number(this.calcAndValidateRedeem(amount, direction)),
        gasSpent: this.swapGasCostBuy,
      }
    }
    return {
      out: Number(this.calcAndValidateDeposit(amount, direction)),
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcInByOut(
    _amountOut: number,
    _direction: boolean,
  ): { inp: number; gasSpent: number } {
    // TODO: add binary search
    throw new HyperBeatError(
      this.uniqueID(),
      `HyperBeatError.calcInByOut unstaking not supported`,
    )
  }

  private checkIsValidSwap(direction: boolean, amount: bigint) {
    if (amount < (direction ? this.minAmount : this.minAmountRedeem)) {
      throw new HyperBeatError(
        this.uniqueID(),
        `HyperBeatError.calcOutByIn amount is less than min redeem limit: amount: ${amount} minStake: ${this.minAmountRedeem}`,
      )
    }
    if (!direction) {
      if (!this.supportsRedeem) {
        throw new HyperBeatError(
          this.uniqueID(),
          `HyperBeatError.calcOutByIn redeem is not supported for token ${this.address}`,
        )
      }
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean) {
    const inPrice = Number(direction ? this.price : this.mTokenPrice)
    const outPrice = Number(direction ? this.mTokenPrice : this.price)

    const inDecimals = direction ? this.token0.decimals : this.token1.decimals
    const outDecimals = direction ? this.token1.decimals : this.token0.decimals

    if (inPrice <= 0n) {
      throw new HyperBeatError(this.uniqueID(), `token price cannot be 0`)
    }
    if (outPrice <= 0n) {
      throw new HyperBeatError(this.uniqueID(), `token price cannot be 0`)
    }

    let ratio1e18: number
    const decDiff = outDecimals - inDecimals

    if (decDiff >= 0) {
      const pow = 10 ** decDiff
      ratio1e18 = (inPrice * pow) / outPrice
    } else {
      const pow = 10 ** -decDiff
      ratio1e18 = inPrice / (outPrice * pow)
    }

    return ratio1e18
  }

  public calcAndValidateRedeem(_amountMTokenIn: bigint, direction: boolean) {
    if (_amountMTokenIn <= 0n) {
      throw new HyperBeatError(this.uniqueID(), 'RV: invalid amount')
    }
    const tokenOutDecimals = this.token0.decimals
    const tokenOutRate = this.price
    const mTokenRate = this.mTokenPrice
    const feeAmount = this._getFeeAmount(_amountMTokenIn, 0n, direction)

    if (_amountMTokenIn <= feeAmount) {
      throw new HyperBeatError(this.uniqueID(), 'RV: amountMTokenIn < fee')
    }

    if (tokenOutRate <= 0n || mTokenRate <= 0n) {
      throw new HyperBeatError(this.uniqueID(), 'RV: rate zero')
    }

    const amountTokenOutWithoutFee = this._truncate(
      ((_amountMTokenIn - feeAmount) * mTokenRate) / tokenOutRate,
      tokenOutDecimals,
    )

    return amountTokenOutWithoutFee / 10n ** (18n - BigInt(tokenOutDecimals))
  }

  public calcAndValidateDeposit(_amountToken: bigint, direction: boolean) {
    const tokenDecimals = this.token0.decimals
    const amountToken = _amountToken * 10n ** (18n - BigInt(tokenDecimals))

    const { amountInUsd, rate } = this._convertTokenToUsd(amountToken)
    const rawFee = this._getFeeAmount(amountToken, 0n, direction)
    const feeTokenAmount = this._truncate(rawFee, tokenDecimals)

    const feeInUsd = (feeTokenAmount * rate) / 10n ** 18n
    const { amountMToken } = this._convertUsdToMToken(amountInUsd - feeInUsd)

    if (amountMToken <= 0n)
      throw new HyperBeatError(
        this.uniqueID(),
        `invalid amount out ${this.token0.address}`,
      )

    return amountMToken
  }

  private _convertTokenToUsd(amount: bigint) {
    const tokenPrice = this.price
    const amountInUsd = (amount * tokenPrice) / 10n ** 18n

    if (tokenPrice <= 0n) {
      throw new HyperBeatError(this.uniqueID(), 'token price cannot be 0')
    }
    return { amountInUsd, rate: this.price }
  }

  private _convertUsdToMToken(amountUsd: bigint) {
    const mTokenRate = this.mTokenPrice
    const amountMToken = (amountUsd * 10n ** 18n) / mTokenRate
    return { amountMToken, mTokenRate }
  }

  private _getFeeAmount(
    amount: bigint,
    additionalFee: bigint,
    direction: boolean,
  ) {
    let feePercent =
      (additionalFee === 0n ? BigInt(this.fee) : additionalFee) +
      (!direction ? this.instantFeeRedeem : this.instantFee)

    if (feePercent > this.ONE_HUNDRED_PERCENT) {
      feePercent = this.ONE_HUNDRED_PERCENT
    }
    return (amount * feePercent) / this.ONE_HUNDRED_PERCENT
  }

  private _truncate(value: bigint, decimals: number) {
    const asToken = this._convertFromBase18(value, decimals)
    return this._convertToBase18(asToken, decimals)
  }

  private _convertFromBase18(originalAmount: bigint, decidedDecimals: number) {
    return this._convert(originalAmount, 18, decidedDecimals)
  }

  private _convertToBase18(originalAmount: bigint, originalDecimals: number) {
    return this._convert(originalAmount, originalDecimals, 18)
  }

  private _convert(
    originalAmount: bigint,
    originalDecimals: number,
    decidedDecimals: number,
  ) {
    if (originalAmount === 0n || originalDecimals === decidedDecimals) {
      return originalAmount
    }
    if (originalDecimals > decidedDecimals) {
      const pow = 10n ** BigInt(originalDecimals - decidedDecimals)
      return originalAmount / pow
    }
    const pow = 10n ** BigInt(decidedDecimals - originalDecimals)
    return originalAmount * pow
  }

  override poolType(): PoolType {
    return PoolType.Stable
  }

  override uniqueID(): string {
    return `${this.address}-${this.token0.address}-${this.token1.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
