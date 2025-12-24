import { getAddress, maxUint256 } from 'viem'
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
import { RPool } from '../RPool'
import { PoolType } from '../types'
import { KhypeError } from './error'

const khypeSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  totalStaked: { type: 'bigUInt' },
  tokenSupply: { type: 'bigUInt' },
  totalClaimed: { type: 'bigUInt' },
  minStakeAmount: { type: 'bigUInt' },
  maxStakeAmount: { type: 'bigUInt' },
  totalSlashing: { type: 'bigUInt' },
  totalRewards: { type: 'bigUInt' },
} as const)

export class KhypeRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.KHype,
    fields: khypeSchema,
  }

  public readonly ONE_ETHER = 1000000000000000000n

  public totalStaked: bigint
  public tokenSupply: bigint
  public totalClaimed: bigint
  public minStakeAmount: bigint
  public maxStakeAmount: bigint
  public totalSlashing: bigint
  public totalRewards: bigint

  constructor(public cfg: InferConfigFromSchema<typeof khypeSchema>) {
    super(
      getAddress(cfg.address),
      cfg.token0,
      cfg.token1,
      0,
      -1n,
      -1n,
      150_000,
      150_000,
    )
    this.totalStaked = cfg.totalStaked
    this.tokenSupply = cfg.tokenSupply
    this.totalClaimed = cfg.totalClaimed
    this.minStakeAmount = cfg.minStakeAmount
    this.maxStakeAmount =
      cfg.maxStakeAmount === 0n ? maxUint256 : cfg.maxStakeAmount
    this.totalSlashing = cfg.totalSlashing
    this.totalRewards = cfg.totalRewards
  }

  readonly serializationSchema = KhypeRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof khypeSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      totalStaked: this.totalStaked,
      tokenSupply: this.tokenSupply,
      totalClaimed: this.totalClaimed,
      minStakeAmount: this.minStakeAmount,
      maxStakeAmount: this.maxStakeAmount,
      totalSlashing: this.totalSlashing,
      totalRewards: this.totalRewards,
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
    const cfg = deserializeToPoolSchema(ctx, khypeSchema)
    return new KhypeRPool(cfg)
  }

  private exchangeRatio(): bigint {
    if (this.tokenSupply === 0n) return this.ONE_ETHER

    const totalHYPE =
      this.totalStaked +
      this.totalRewards -
      this.totalClaimed -
      this.totalSlashing

    return this.mulDiv(totalHYPE, this.ONE_ETHER, this.tokenSupply)
  }

  private convertToToken1(amountToken0: bigint): bigint {
    const r = this.exchangeRatio()
    return this.mulDiv(amountToken0, this.ONE_ETHER, r)
  }

  calcOutByIn(
    _amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const amountIn = BigInt(Math.floor(_amountIn))
    this.checkStakeLimits(amountIn)
    if (direction) {
      const net = amountIn
      const out = this.convertToToken1(net)
      return { out: Number(out), gasSpent: this.swapGasCostSell }
    }
    throw new KhypeError(
      this.uniqueID(),
      `KhypeRPool.calcOutByIn unstaking not supported`,
    )
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      const exchangeRatio = this.exchangeRatio()
      const inp = this.mulDiv(
        BigInt(Math.floor(amountOut)),
        exchangeRatio,
        this.ONE_ETHER,
      )
      this.checkStakeLimits(inp)
      return {
        inp: Number(inp),
        gasSpent: this.swapGasCostSell,
      }
    }
    throw new KhypeError(
      this.uniqueID(),
      `KhypeRPool.calcInByOut unstaking not supported`,
    )
  }

  mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('Division by zero')
    }

    const product = a * b
    const numerator = product + denominator
    return numerator / denominator
  }

  ceilMulDiv(a: bigint, b: bigint, d: bigint): bigint {
    if (d === 0n) throw new Error('KHypeRPool.ceilMulDiv: div by zero')
    return (a * b + d - 1n) / d
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const exchangeratio = this.exchangeRatio()
    const priceRaw = direction
      ? Number(this.ceilMulDiv(this.ONE_ETHER, this.ONE_ETHER, exchangeratio))
      : Number(exchangeratio)

    return priceRaw / 10 ** this.token0.decimals
  }

  checkStakeLimits(amount: bigint) {
    if (amount < this.minStakeAmount) {
      throw new KhypeError(
        this.uniqueID(),
        `KhypeRPool.calcOutByIn amount is less than min staking limit: amount: ${amount} minStake: ${this.minStakeAmount}`,
      )
    }
    if (amount > this.maxStakeAmount) {
      throw new KhypeError(
        this.uniqueID(),
        `KhypeRPool.calcOutByIn amount is greater than max staking limit: amount: ${amount} maxStake: ${this.maxStakeAmount}`,
      )
    }
  }

  override poolType(): PoolType {
    return PoolType.Khype
  }

  override uniqueID(): string {
    return `${this.poolType()}-${this.address}`
  }
}
