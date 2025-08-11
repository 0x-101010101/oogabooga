import { type Address, getAddress } from 'viem'
import { PoolType, RPool, type RToken } from '../RPool'
import { HyperBeatError } from './error'

export class HyperBeatUSDTVaultRPool extends RPool {
  public readonly ONE_ETHER = 1000000000000000000n
  public readonly ONE_HUNDRED_PERCENT = 10000n
  public readonly STABLECOIN_RATE = 10n ** 18n

  public mTokenDataAddress: Address
  public dataFeed: Address
  public stable: boolean
  public price: bigint
  public decimals: number
  public mTokenPrice: bigint
  public vault: Address
  public redemptionVault: Address
  public instantFee: bigint
  public minAmount: bigint
  public instantFeeRedeem: bigint
  public minAmountRedeem: bigint
  public supportsRedeem: boolean

  constructor(
    address: Address,
    vault: Address,
    redemptionVault: Address,
    token0: RToken,
    token1: RToken,
    mTokenDataAddress: Address,
    dataFeed: Address,
    fee: number,
    stable: boolean,
    decimals: number,
    price: bigint,
    mTokenPrice: bigint,
    instantFee: bigint,
    instantFeeRedeem: bigint,
    minAmount: bigint,
    minAmountRedeem: bigint,
    supportsRedeem: boolean,
  ) {
    super(getAddress(address), token0, token1, fee, -1n, -1n, 150_000, 150_000)
    this.mTokenDataAddress = mTokenDataAddress
    this.dataFeed = dataFeed
    this.stable = stable
    this.decimals = decimals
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
    const inPrice = direction ? this.price : this.mTokenPrice
    const outPrice = direction ? this.mTokenPrice : this.price

    const inDecimals = 18
    const outDecimals = 18

    if (inPrice <= 0n) {
      throw new HyperBeatError(this.uniqueID(), `token price cannot be 0`)
    }
    if (outPrice <= 0n) {
      throw new HyperBeatError(this.uniqueID(), `token price cannot be 0`)
    }

    let ratio1e18: bigint
    const decDiff = BigInt(outDecimals - inDecimals)

    if (decDiff >= 0n) {
      const pow = 10n ** decDiff
      ratio1e18 = (inPrice * 10n ** 18n * pow) / outPrice
    } else {
      const pow = 10n ** -decDiff
      ratio1e18 = (inPrice * 10n ** 18n) / (outPrice * pow)
    }

    return Number(ratio1e18)
  }

  public calcAndValidateRedeem(_amountMTokenIn: bigint, direction: boolean) {
    if (_amountMTokenIn <= 0n) {
      throw new HyperBeatError(this.uniqueID(), 'RV: invalid amount')
    }
    const tokenOutDecimals = this.decimals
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
    const tokenDecimals = this.decimals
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
    return PoolType.Khype
  }

  override uniqueID(): string {
    return `hyperbeatstable-${this.address}`
  }
}
