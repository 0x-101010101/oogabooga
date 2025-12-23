import LowLiquidityError from '../error/LowLiquidityError'
import SingleSideLiquidity from '../error/SingleSideLiquidityError'
import { PoolTypeIndex } from '../router/PoolTypeIndex'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../serializer/SerialisationHelpers'
import {
  erc4626BaseSchema,
  type InferConfigFromSchema,
} from '../serializer/schema/PoolSchemaBuilder'
import type {
  DeserializationContext,
  SerializationContext,
} from '../serializer/types'
import { RPool } from './RPool.js'
import { PoolType } from './types'

export enum ERC4626SupportedDirection {
  BOTH = 0,
  DEPOSIT = 1,
  REDEEM = 2,
}

export {
  createERC4626PoolSchema,
  erc4626BaseSchema,
} from '../serializer/schema/PoolSchemaBuilder'

const erc4626Schema = erc4626BaseSchema

export type ERC4626RPoolConfig = InferConfigFromSchema<typeof erc4626Schema>

export class ERC4626RPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.ERC4626,
    fields: erc4626Schema,
  }

  supportedDirection: ERC4626SupportedDirection

  constructor(public cfg: ERC4626RPoolConfig) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      cfg.swapGasCostBuy,
      cfg.swapGasCostSell,
    )
    this.supportedDirection =
      cfg.supportedDirection as ERC4626SupportedDirection
  }

  readonly serializationSchema = ERC4626RPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof erc4626Schema> {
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
    const cfg = deserializeToPoolSchema(ctx, erc4626Schema)
    return new ERC4626RPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.Vault4626
  }

  protected totalAssets(): bigint {
    return this.reserve0
  }
  protected totalSupply(): bigint {
    return this.reserve1
  }

  protected convertToShares(assets: bigint): bigint {
    return (assets * this.totalSupply()) / this.totalAssets()
  }

  protected convertToAssets(shares: bigint): bigint {
    return (shares * this.totalAssets()) / this.totalSupply()
  }

  protected canDeposit(): boolean {
    return this.supportedDirection !== ERC4626SupportedDirection.REDEEM
  }

  protected canRedeem(): boolean {
    return this.supportedDirection !== ERC4626SupportedDirection.DEPOSIT
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const inp = BigInt(Math.round(amountIn))
    if (direction) {
      // deposit
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )

      return {
        out: Math.round(Number(this.convertToShares(inp))),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      // redeem
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )

      const out = this.convertToAssets(inp)
      if (out > this.totalAssets()) {
        throw new LowLiquidityError(this.uniqueID(), 'Not enough assets')
      }
      return {
        out: Math.round(Number(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const out = BigInt(Math.round(amountOut))
    if (direction) {
      // mint
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )
      return {
        inp: Number(this.convertToAssets(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      // withdraw
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )
      if (out > this.totalSupply()) {
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
        }
      }
      return {
        inp: Number(this.convertToShares(out)),
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      // buy
      if (!this.canDeposit())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Deposit not supported',
        )
      return Number(this.totalSupply()) / Number(this.totalAssets())
    } else {
      // sell
      if (!this.canRedeem())
        throw new SingleSideLiquidity(
          this.uniqueID(),
          'ERC4626: Redeem not supported',
        )
      return Number(this.totalAssets()) / Number(this.totalSupply())
    }
  }
}
