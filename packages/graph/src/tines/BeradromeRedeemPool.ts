import LowLiquidityError from '../error/LowLiquidityError.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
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

const beradromeRedeemSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
} as const)

/**
 * Beradrome Redeem Pool
 * This pool is a special pool that is used to redeem Beradrome tokens.
 * Only utilizes `reserves0` state as `frReserves0`
 * Always trades the tokens 1 to 1
 * Trades in only one direction from token1 to token0
 */
export class BeradromeRedeemRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.BeradromeRedeem,
    fields: beradromeRedeemSchema,
  }

  // Reserve0 serves as the frReserves0
  // Updating reserves should only affect reserve0
  constructor(public cfg: InferConfigFromSchema<typeof beradromeRedeemSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      0n,
      undefined,
      routeGasEstimates.BERADROME_REDEEM,
      routeGasEstimates.BERADROME_REDEEM,
    )
  }

  readonly serializationSchema = BeradromeRedeemRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof beradromeRedeemSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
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
    const cfg = deserializeToPoolSchema(ctx, beradromeRedeemSchema)
    return new BeradromeRedeemRPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.BondingCurveFloor
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    // Should not accept buying. Only trading token1 for token0
    if (direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BDR: Only supports selling',
      )
    }
    if (amountIn > this.reserve0) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'BDR: Insufficient reserves to redeem',
      )
    }

    return {
      out: amountIn,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    // Should not accept buying. Only trading token1 for token0
    if (direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BDR: Only supports selling',
      )
    }
    if (amountOut > this.reserve0) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: Number.POSITIVE_INFINITY,
      }
    }

    return {
      inp: amountOut,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      return -1
    } else {
      return 1
    }
  }

  override uniqueID(): string {
    return `bdr-${this.address}`
  }
}
