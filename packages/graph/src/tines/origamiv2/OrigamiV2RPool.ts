import { getAddress } from 'viem'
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
import { ERC4626RPool, ERC4626SupportedDirection } from '../ERC4626RPool.js'

const origamiV2Schema = createPoolSchema({
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  withdrawFee: { type: 'uint16' },
} as const)

export type OrigamiV2RPoolConfig = InferConfigFromSchema<
  typeof origamiV2Schema
> & {
  withdrawFee: number // Actual fee value, not the uint16 representation
}

export class OrigamiV2RPool extends ERC4626RPool {
  static readonly schema: {
    poolTypeIndex: PoolTypeIndex
    fields: typeof origamiV2Schema
  } = {
    poolTypeIndex: PoolTypeIndex.OrigamiV2,
    fields: origamiV2Schema,
  }

  withdrawFee: number
  public declare cfg: OrigamiV2RPoolConfig

  constructor(cfg: OrigamiV2RPoolConfig) {
    const SMALL_FEE_FRACTION = 10_000
    super({
      // address of the vault
      address: getAddress(cfg.token1.address),
      token0: cfg.token0,
      token1: cfg.token1,
      reserve0: cfg.reserve0,
      reserve1: cfg.reserve1,
      // Taken from
      swapGasCostBuy: routeGasEstimates.ORIGAMI_V2_DEPOSIT,
      swapGasCostSell: routeGasEstimates.ORIGAMI_V2_REDEEM,
      supportedDirection: ERC4626SupportedDirection.BOTH,
    })
    this.cfg = cfg
    // Convert uint16 value to actual fee (multiply by SMALL_FEE_FRACTION)
    this.withdrawFee =
      typeof cfg.withdrawFee === 'number'
        ? cfg.withdrawFee * SMALL_FEE_FRACTION
        : cfg.withdrawFee
  }

  readonly serializationSchema = OrigamiV2RPool.schema

  override getSerializableValues(): InferConfigFromSchema<
    typeof origamiV2Schema
  > {
    const SMALL_FEE_FRACTION = 10_000
    return {
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      withdrawFee: Math.floor(this.withdrawFee / SMALL_FEE_FRACTION),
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
    const cfg = deserializeToPoolSchema(ctx, origamiV2Schema)
    return new OrigamiV2RPool(cfg)
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) {
      return super.calcOutByIn(amountIn, direction)
    } else {
      return super.calcOutByIn(amountIn * (1 - this.withdrawFee), false)
    }
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      return super.calcInByOut(amountOut, direction)
    } else {
      const { inp, gasSpent } = super.calcInByOut(amountOut, direction)
      return { inp: Math.round(inp * (1 - this.withdrawFee)), gasSpent }
    }
  }

  override uniqueID(): string {
    return `origami-${this.address}`
  }
}
