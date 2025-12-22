import LowLiquidityError from '../error/LowLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { PoolTypeIndex } from '../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../serializer/types.js'
import { RPool } from './RPool.js'
import { PoolType } from './types.js'

const beradromeSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  virtualReserve0: { type: 'bigUInt' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
} as const)

/**
 * token0 is the base = honey currently
 * token1 is the token = bero currently
 */
export class BeradromeRPool extends RPool {
  reserve0Number: number
  reserve1Number: number

  readonly virtualReserve0Number: number
  virtualReserve0: bigint

  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Beradrome,
    fields: beradromeSchema,
  }

  constructor(public cfg: InferConfigFromSchema<typeof beradromeSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0.003,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      routeGasEstimates.BERADROME_BUY,
      routeGasEstimates.BERADROME_SELL,
    )
    this.virtualReserve0 = cfg.virtualReserve0
    this.virtualReserve0Number = Number(cfg.virtualReserve0 || '0')
    this.reserve0Number = Number(cfg.reserve0 || '0')
    this.reserve1Number = Number(cfg.reserve1 || '0')
  }

  readonly serializationSchema = BeradromeRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof beradromeSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      virtualReserve0: this.virtualReserve0,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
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
    const cfg = deserializeToPoolSchema(ctx, beradromeSchema)
    return new BeradromeRPool(cfg)
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve0Number = Number(res0)
    this.reserve1 = res1
    this.reserve1Number = Number(res1)
    // Update config for serialization
    this.cfg.reserve0 = res0
    this.cfg.reserve1 = res1
  }

  override poolType(): PoolType {
    return PoolType.BondingCurve
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    // If selling
    if (!direction) {
      if (
        amountIn >
        (this.reserve1Number * this.reserve0Number) / this.virtualReserve0Number
      ) {
        throw new LowLiquidityError(
          this.uniqueID(),
          'BD: ExceedsSwapMarketReserves',
        )
      }
    }

    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const out = (y * amountIn) / (x / (1 - this.fee) + amountIn)

    return {
      out,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const amountInWithoutFee = Math.floor(amountIn * (1 - this.fee) * 1000) // rounding of amount without fee
    const out = (y * amountInWithoutFee) / (x * 1000 + amountInWithoutFee)
    return Math.floor(out) // rounding of output
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    // TODO: check if selling

    const input = (x * amountOut) / (1 - this.fee) / (y - amountOut)
    return {
      inp: input,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    return this.calcPrice(0, direction, false)
  }

  calcPrice(
    amountIn: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    const x = direction
      ? this.reserve0Number + this.virtualReserve0Number
      : this.reserve1Number
    const y = direction
      ? this.reserve1Number
      : this.reserve0Number + this.virtualReserve0Number
    const oneMinusFee = takeFeeIntoAccount ? 1 - this.fee : 1
    const xf = x / oneMinusFee
    return (y * xf) / (xf + amountIn) / (xf + amountIn)
  }
}
