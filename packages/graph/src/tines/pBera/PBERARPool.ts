import type { Address } from 'viem'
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

const pBeraPoolSchema = createPoolSchema({
  stacker: { type: 'address' },
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_fee_bps' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

/**
 * Token0 is the wbera, token1 is the pBera
 */
export class PBERARPool extends BridgeUnlimited {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.PBera,
    fields: pBeraPoolSchema,
  }

  public stacker: Address

  constructor(public cfg: InferConfigFromSchema<typeof pBeraPoolSchema>) {
    super({
      address: cfg.address,
      token0: cfg.token0,
      token1: cfg.token1,
      fee: cfg.fee,
      swapGasCostBuy: cfg.swapGasCostBuy,
      swapGasCostSell: cfg.swapGasCostSell,
    })

    this.stacker = cfg.stacker
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  readonly serializationSchema = PBERARPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof pBeraPoolSchema> {
    return {
      stacker: this.stacker,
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
    const cfg = deserializeToPoolSchema(ctx, pBeraPoolSchema)
    return new PBERARPool(cfg)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcOutByIn(amountIn, direction)
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcInByOut(amountOut, direction)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `PBERA:${this.stacker}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
