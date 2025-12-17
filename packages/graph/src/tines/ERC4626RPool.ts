import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { PoolTypeIndex } from '../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../serializer/schema/PoolSchemaBuilder.js'
import type { SchemaDef } from '../serializer/schema/schema.types.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../serializer/types.js'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types.js'

// Making enum for ease of serialization.
export enum ERC4626SupportedDirection {
  BOTH = 0,
  DEPOSIT = 1,
  REDEEM = 2,
}

const erc4626Schema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
  supportedDirection: { type: 'uint8' },
} as const)

export class ERC4626RPool extends RPool {
  static readonly schema: {
    poolTypeIndex: PoolTypeIndex
    fields: SchemaDef
  } = {
    poolTypeIndex: PoolTypeIndex.ERC4626,
    fields: erc4626Schema,
  }

  supportedDirection: ERC4626SupportedDirection

  constructor(
    cfg:
      | InferConfigFromSchema<typeof erc4626Schema>
      | {
          address: Address
          token0: RToken
          token1: RToken
          reserve0: bigint
          reserve1: bigint
          swapGasCostBuy: number
          swapGasCostSell: number
          supportedDirection: ERC4626SupportedDirection
        }
      | Record<string, unknown>, // Allow child classes to pass their own config types
  ) {
    const erc4626Cfg = cfg as {
      address: Address
      token0: RToken
      token1: RToken
      reserve0: bigint
      reserve1: bigint
      swapGasCostBuy: number
      swapGasCostSell: number
      supportedDirection: ERC4626SupportedDirection
    }
    super(
      erc4626Cfg.address,
      erc4626Cfg.token0,
      erc4626Cfg.token1,
      0,
      erc4626Cfg.reserve0,
      erc4626Cfg.reserve1,
      undefined,
      erc4626Cfg.swapGasCostBuy,
      erc4626Cfg.swapGasCostSell,
    )
    this.supportedDirection =
      erc4626Cfg.supportedDirection as ERC4626SupportedDirection
  }

  readonly serializationSchema:
    | typeof ERC4626RPool.schema
    | { poolTypeIndex: PoolTypeIndex; fields: SchemaDef } = ERC4626RPool.schema

  getSerializableValues():
    | InferConfigFromSchema<typeof erc4626Schema>
    | Record<string, unknown> {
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

    serializeFromPoolSchema(
      ctx,
      schema.fields,
      values as InferConfigFromSchema<typeof erc4626Schema>,
    )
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
