import type { Address } from 'viem'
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
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited.js'
import { PoolType } from '../types.js'

const pendleSYSchema = createPoolSchema({
  token0: { type: 'token' },
  token1: { type: 'token' },
} as const)

/**
 * Token0 is the asset, token1 is the sy token
 */
export class PendleSYRPool extends BridgeUnlimited {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.PendleSY,
    fields: pendleSYSchema,
  }

  // Address is the factory, and is the same for all pools
  constructor(public cfg: InferConfigFromSchema<typeof pendleSYSchema>) {
    super({
      address: cfg.token1.address as Address,
      token0: cfg.token0,
      token1: cfg.token1,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.PENDLE_SY_DEPOSIT,
      swapGasCostSell: routeGasEstimates.PENDLE_SY_REDEEM,
    })
    // PY can mint infinite amount, supply between 0 and 1 are the same
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  // @ts-expect-error - Different schema type than base class, but serialize/deserialize handle it correctly
  readonly serializationSchema = PendleSYRPool.schema

  // @ts-expect-error - Different return type than base class, but serialize/deserialize handle it correctly
  getSerializableValues(): InferConfigFromSchema<typeof pendleSYSchema> {
    return {
      token0: this.token0,
      token1: this.token1,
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
    const cfg = deserializeToPoolSchema(ctx, pendleSYSchema)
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
