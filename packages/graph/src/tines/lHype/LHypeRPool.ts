import type { Address } from 'viem'
import SingleSideLiquidity from '../../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
import { PoolTypeIndex } from '../../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../serializer/types.js'
import { RPool } from '../RPool.js'
import { PoolType } from '../types.js'
import type { RateProviderData } from './types.js'

const LHYPE_DEPOSITOR_BASE_TOKEN =
  '0x5555555555555555555555555555555555555555' as Address // teller -> accountant.base()
const ONE_SHARE = BigInt(10 ** 18) // 10 ** vault.decimals()
const DECIMALS = 18 // teller -> accountant.decimals()
const FEE = 0 // teller -> accountant state fee

function changeDecimals(
  amount: bigint,
  fromDecimals: number,
  toDecimals: number,
): bigint {
  if (fromDecimals === toDecimals) {
    return amount
  } else if (fromDecimals < toDecimals) {
    return amount * 10n ** BigInt(toDecimals - fromDecimals)
  } else {
    return amount / 10n ** BigInt(fromDecimals - toDecimals)
  }
}

const lhypeSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  accountantExchangeRate: { type: 'bigUInt' },
  exchangeRateInQuoteDecimals: { type: 'bigUInt' },
  isPeggedToBase: { type: 'uint8' },
} as const)

/**
 * Token0 is the ERC20 => token1 is the lHype one way swap
 */
export class LHypeRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.LHype,
    fields: lhypeSchema,
  }

  accountantExchangeRate: bigint
  token0RateData: RateProviderData

  constructor(public cfg: InferConfigFromSchema<typeof lhypeSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      FEE,
      -1n,
      -1n,
      undefined,
      routeGasEstimates.LHYPE_BUY,
      undefined,
    )

    this.accountantExchangeRate = cfg.accountantExchangeRate
    this.token0RateData = {
      exchangeRateInQuoteDecimals: cfg.exchangeRateInQuoteDecimals,
      isPeggedToBase: cfg.isPeggedToBase === 1,
    }
  }

  readonly serializationSchema = LHypeRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof lhypeSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      accountantExchangeRate: this.accountantExchangeRate,
      exchangeRateInQuoteDecimals:
        this.token0RateData.exchangeRateInQuoteDecimals,
      isPeggedToBase: this.token0RateData.isPeggedToBase ? 1 : 0,
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(ctx, lhypeSchema)
    return new LHypeRPool(cfg)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }

    const depositAmount = BigInt(Math.floor(amountIn))

    let rate
    if (this.token0.address === LHYPE_DEPOSITOR_BASE_TOKEN) {
      rate = this.accountantExchangeRate
    } else {
      const quoteDecimals = this.token0.decimals
      const exchangeRateInQuoteDecimals = changeDecimals(
        this.accountantExchangeRate,
        DECIMALS,
        quoteDecimals,
      )

      if (this.token0RateData.isPeggedToBase) {
        rate = exchangeRateInQuoteDecimals
      } else {
        const quoteRate = this.token0RateData.exchangeRateInQuoteDecimals
        const oneQuote = 10n ** BigInt(quoteDecimals)
        rate = (oneQuote * exchangeRateInQuoteDecimals) / quoteRate
      }
    }

    return {
      out: Number((depositAmount * ONE_SHARE) / rate),
      gasSpent: this.swapGasCostBuy,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }

    const desiredOut = BigInt(Math.floor(amountOut))

    let rate
    if (this.token0.address === LHYPE_DEPOSITOR_BASE_TOKEN) {
      rate = this.accountantExchangeRate
    } else {
      const quoteDecimals = this.token0.decimals
      const exchangeRateInQuoteDecimals = changeDecimals(
        this.accountantExchangeRate,
        DECIMALS,
        quoteDecimals,
      )

      if (this.token0RateData.isPeggedToBase) {
        rate = exchangeRateInQuoteDecimals
      } else {
        const quoteRate = this.token0RateData.exchangeRateInQuoteDecimals
        const oneQuote = 10n ** BigInt(quoteDecimals)
        rate = (oneQuote * exchangeRateInQuoteDecimals) / quoteRate
      }
    }

    return {
      inp: Number((desiredOut * rate) / ONE_SHARE),
      gasSpent: this.swapGasCostBuy,
    }
  }

  override uniqueID(): string {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}`
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }

    let rate
    if (this.token0.address === LHYPE_DEPOSITOR_BASE_TOKEN) {
      rate = this.accountantExchangeRate
    } else {
      const quoteDecimals = this.token0.decimals
      const exchangeRateInQuoteDecimals = changeDecimals(
        this.accountantExchangeRate,
        DECIMALS,
        quoteDecimals,
      )

      if (this.token0RateData.isPeggedToBase) {
        rate = exchangeRateInQuoteDecimals
      } else {
        const quoteRate = this.token0RateData.exchangeRateInQuoteDecimals
        const oneQuote = 10n ** BigInt(quoteDecimals)
        rate = (oneQuote * exchangeRateInQuoteDecimals) / quoteRate
      }
    }

    return Number(ONE_SHARE) / Number(rate)
  }

  override poolType(): PoolType {
    return PoolType.LHype
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
