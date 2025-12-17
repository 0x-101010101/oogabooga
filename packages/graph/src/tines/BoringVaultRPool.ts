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
import type {
  DeserializationContext,
  SerializationContext,
} from '../serializer/types.js'
import { RPool } from './RPool.js'
import { PoolType } from './types.js'

const boringVaultSchema = createPoolSchema({
  token0: { type: 'token' },
  token1: { type: 'token' },
  quoteRate: { type: 'float64' },
  depositGasEstimate: { type: 'uint24' },
} as const)

export class BoringVaultRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.BoringVault,
    fields: boringVaultSchema,
  }

  quoteRate: number
  ONE_SHARE: number
  depositGasEstimate: number

  constructor(public cfg: InferConfigFromSchema<typeof boringVaultSchema>) {
    super(
      cfg.token0.address,
      cfg.token0,
      cfg.token1,
      0, // no fee on deposit
      -1n, // reserves0
      -1n, // reserves1
      undefined,
      cfg.depositGasEstimate,
    )
    this.depositGasEstimate = cfg.depositGasEstimate
    this.quoteRate = cfg.quoteRate
    this.ONE_SHARE = 10 ** cfg.token1.decimals // same as share token decimals
  }

  readonly serializationSchema = BoringVaultRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof boringVaultSchema> {
    return {
      token0: this.token0,
      token1: this.token1,
      quoteRate: this.quoteRate,
      depositGasEstimate: this.depositGasEstimate,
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
    const cfg = deserializeToPoolSchema(ctx, boringVaultSchema)
    return new BoringVaultRPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.BoringVault
  }

  override uniqueID(): string {
    return `${this.address}-${this.token1.address}`
  }

  private mulDivDown(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('mulDiv: Division by zero')
    }
    return (a * b) / denominator
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    const rateInQuote = this.quoteRate
    const out = this.mulDivDown(
      BigInt(Math.floor(amountIn)),
      BigInt(this.ONE_SHARE),
      BigInt(rateInQuote),
    )
    return {
      out: Number(out),
      gasSpent: this.swapGasCostBuy,
    }
  }

  // TODO: check maths
  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    const inpBig = this.mulDivDown(
      BigInt(Math.floor(amountOut)),
      BigInt(this.quoteRate),
      BigInt(this.ONE_SHARE),
    )

    const inp = Number(inpBig)

    return {
      inp,
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    // get rate of token0 to token1

    return this.quoteRate
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
