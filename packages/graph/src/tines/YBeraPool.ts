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
import { BridgeUnlimited } from './BridgeBidirectionalUnlimited'
import { PoolType } from './types'

const yBeraPoolSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_fee_bps' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

/**
 * Token0 is the wbera, token1 is the ybera
 */
export class YBERAPool extends BridgeUnlimited {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.YBera,
    fields: yBeraPoolSchema,
  }

  // Address is the factory, and is the same for all pools
  constructor(public cfg: InferConfigFromSchema<typeof yBeraPoolSchema>) {
    super(cfg)
    // can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  readonly serializationSchema = YBERAPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof yBeraPoolSchema> {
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
    const cfg = deserializeToPoolSchema(ctx, yBeraPoolSchema)
    return new YBERAPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `YBERA:${this.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
