import SingleSideLiquidity from '../../error/SingleSideLiquidityError'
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
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType } from '../types'

const stHypePoolSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_fee_bps' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

/**
 * Token0 is the wHype, token1 is the stHype
 */
export class StHypeRPool extends BridgeUnlimited {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.STHype,
    fields: stHypePoolSchema,
  }

  constructor(public cfg: InferConfigFromSchema<typeof stHypePoolSchema>) {
    super(cfg)
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  readonly serializationSchema = StHypeRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof stHypePoolSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      fee: this.fee,
      swapGasCostBuy: this.swapGasCostBuy,
      swapGasCostSell: this.swapGasCostSell,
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
    const cfg = deserializeToPoolSchema(ctx, stHypePoolSchema)
    return new StHypeRPool(cfg)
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
    return super.calcOutByIn(amountIn, true)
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
    return super.calcInByOut(amountOut, true)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
