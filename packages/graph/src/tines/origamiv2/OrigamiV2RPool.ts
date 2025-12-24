import { routeGasEstimates } from '../../router'
import { PoolTypeIndex } from '../../router/PoolTypeIndex'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../../serializer/SerialisationHelpers'
import type { InferConfigFromSchema } from '../../serializer/schema/schema.types'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../serializer/types'
import {
  createERC4626PoolSchema,
  ERC4626RPool,
  ERC4626SupportedDirection,
} from '../ERC4626RPool'

const origamiV2Schema = createERC4626PoolSchema({
  withdrawFee: { type: 'uint24_fee_bps_small' },
} as const)

export type OrigamiV2RPoolConfig = InferConfigFromSchema<typeof origamiV2Schema>

export class OrigamiV2RPool extends ERC4626RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.OrigamiV2,
    fields: origamiV2Schema,
  }

  withdrawFee: number

  constructor(public cfg: OrigamiV2RPoolConfig) {
    super({
      ...cfg,
      supportedDirection: ERC4626SupportedDirection.BOTH,
      swapGasCostBuy: routeGasEstimates.ORIGAMI_V2_DEPOSIT,
      swapGasCostSell: routeGasEstimates.ORIGAMI_V2_REDEEM,
    })
    this.withdrawFee = cfg.withdrawFee
  }

  readonly serializationSchema = OrigamiV2RPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof origamiV2Schema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      swapGasCostBuy: this.swapGasCostBuy,
      swapGasCostSell: this.swapGasCostSell,
      supportedDirection: this.supportedDirection,
      withdrawFee: this.withdrawFee,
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
