import { logger } from '@oogabooga/core/logger'
import { getAddress } from 'viem'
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
import type { RToken } from '../types.js'

const TYPICAL_SWAP_GAS_COST = 86_000

const weberaSchema = createPoolSchema({
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
} as const)

export type WeBeraRPoolConfig = InferConfigFromSchema<typeof weberaSchema>

export class WeBeraRPool extends ERC4626RPool {
  static readonly schema: {
    poolTypeIndex: PoolTypeIndex
    fields: typeof weberaSchema
  } = {
    poolTypeIndex: PoolTypeIndex.WeBera,
    fields: weberaSchema,
  }

  public declare cfg: WeBeraRPoolConfig

  constructor(cfg: WeBeraRPoolConfig) {
    super({
      // address of the vault
      address: getAddress(cfg.token1.address),
      token0: cfg.token0,
      token1: cfg.token1,
      reserve0: cfg.reserve0,
      reserve1: cfg.reserve1,
      swapGasCostBuy: TYPICAL_SWAP_GAS_COST,
      swapGasCostSell: TYPICAL_SWAP_GAS_COST,
      supportedDirection: ERC4626SupportedDirection.BOTH,
    })
    this.cfg = cfg
  }

  readonly serializationSchema = WeBeraRPool.schema

  override getSerializableValues(): InferConfigFromSchema<typeof weberaSchema> {
    return {
      token0: this.token0,
      token1: this.token1,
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
    const cfg = deserializeToPoolSchema(ctx, weberaSchema)
    return new WeBeraRPool(cfg)
  }

  override uniqueID(): string {
    return `webera-${this.address}`
  }

  addReserves(res0Delta: bigint, res1Delta: bigint): boolean {
    const updatedRes1 = this.reserve0 + res0Delta
    const updatedRes0 = this.reserve1 + res1Delta
    if (updatedRes0 < 0n || updatedRes1 < 0n) {
      logger.info('WeBeraRPool: adding negative reserves', {
        address: this.address,
        token0Addr: this.token0.address,
        token0: this.token0.symbol,
        token1Addr: this.token1.address,
        currRes0: this.reserve0,
        addRes0: res0Delta,
        currRes1: this.reserve1,
        addRes1: res1Delta,
      })
      return false
    }
    this.updateReserves(updatedRes0, updatedRes1)
    // Update config for serialization
    this.cfg.reserve0 = updatedRes0
    this.cfg.reserve1 = updatedRes1
    return true
  }

  static from(
    token0: RToken,
    token1: RToken,
    totalIdleAssets: bigint,
    totalOutstandingDebt: bigint,
    shareSupply: bigint,
  ): WeBeraRPool {
    return new WeBeraRPool({
      token0,
      token1,
      reserve0: totalIdleAssets + totalOutstandingDebt,
      reserve1: shareSupply,
    })
  }
}
