import { logger } from '@oogabooga/core/logger'
import { getAddress } from 'viem'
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
import type { RToken } from '../types'

const TYPICAL_SWAP_GAS_COST = 86_000

const weberaSchema = createERC4626PoolSchema({})

export type WeBeraRPoolConfig = InferConfigFromSchema<typeof weberaSchema>

export class WeBeraRPool extends ERC4626RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.WeBera,
    fields: weberaSchema,
  }

  constructor(public cfg: WeBeraRPoolConfig) {
    // WeBera always uses BOTH direction and fixed gas costs
    super({
      ...cfg,
      supportedDirection: ERC4626SupportedDirection.BOTH,
      swapGasCostBuy: TYPICAL_SWAP_GAS_COST,
      swapGasCostSell: TYPICAL_SWAP_GAS_COST,
    })
  }

  readonly serializationSchema = WeBeraRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof weberaSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      swapGasCostBuy: this.swapGasCostBuy,
      swapGasCostSell: this.swapGasCostSell,
      supportedDirection: this.supportedDirection,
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
      address: getAddress(token1.address), // vault address
      token0,
      token1,
      reserve0: totalIdleAssets + totalOutstandingDebt,
      reserve1: shareSupply,
      swapGasCostBuy: TYPICAL_SWAP_GAS_COST,
      swapGasCostSell: TYPICAL_SWAP_GAS_COST,
      supportedDirection: ERC4626SupportedDirection.BOTH,
    })
  }
}
