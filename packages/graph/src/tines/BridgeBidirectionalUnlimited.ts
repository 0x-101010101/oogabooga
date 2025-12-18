import { type Address, maxUint256 } from 'viem'
import { PoolTypeIndex } from '../router/PoolBinarySerialization.js'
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

const bridgeUnlimitedSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_univ2' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

export class BridgeUnlimited extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Bridge,
    fields: bridgeUnlimitedSchema,
  }

  constructor(public cfg: InferConfigFromSchema<typeof bridgeUnlimitedSchema>) {
    super(
      cfg.address as Address,
      cfg.token0,
      cfg.token1,
      cfg.fee,
      -1n,
      -1n,
      0,
      cfg.swapGasCostBuy,
      cfg.swapGasCostSell,
    )
  }

  readonly serializationSchema = BridgeUnlimited.schema

  getSerializableValues(): InferConfigFromSchema<typeof bridgeUnlimitedSchema> {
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
    const cfg = deserializeToPoolSchema(ctx, bridgeUnlimitedSchema)
    return new BridgeUnlimited(cfg)
  }

  override getReserve0() {
    return maxUint256
  }
  override getReserve1() {
    return maxUint256
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        out: Math.floor(amountIn * (1 - this.fee)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    const out = amountIn * 10 ** exponent

    return {
      out: Math.floor(out * (1 - this.fee)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.token0.decimals === this.token1.decimals) {
      return {
        inp: Math.floor(amountOut / (1 - this.fee)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    const exponent = !direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals
    const inp = amountOut * 10 ** exponent

    return {
      inp: Math.floor(inp / (1 - this.fee)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const exponent = direction
      ? this.token1.decimals - this.token0.decimals
      : this.token0.decimals - this.token1.decimals

    return 10 ** exponent
  }

  override alwaysAppropriateForPricing() {
    return true
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `${this.address.toLowerCase()}-${this.token0.address.toLowerCase()}-${this.token1.address.toLowerCase()}`
  }
}
