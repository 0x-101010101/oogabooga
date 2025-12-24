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

const pendleSYPoolSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_fee_bps' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

/**
 * Token0 is the asset, token1 is the sy token
 */
export class PendleSYRPool extends BridgeUnlimited {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.PendleSY,
    fields: pendleSYPoolSchema,
  }

  // Address is the factory, and is the same for all pools
  constructor(public cfg: InferConfigFromSchema<typeof pendleSYPoolSchema>) {
    super(cfg)
    // PY can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  readonly serializationSchema = PendleSYRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof pendleSYPoolSchema> {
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
    const cfg = deserializeToPoolSchema(ctx, pendleSYPoolSchema)
    return new PendleSYRPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `PSY:${this.address}-${this.token0.address}-${this.token1.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
