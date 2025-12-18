import LockedPoolError from '../../error/LockedPoolError.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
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
import { RPool } from '../RPool.js'

export type ObricState = {
  reserveX: bigint
  reserveY: bigint
  currentXK: bigint
  K: bigint
  feeMillionth: bigint
  multMaxAge: bigint
  multUpdateTime: bigint
  isLocked: boolean
}

const obricSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  xK: { type: 'bigUInt' },
  k: { type: 'bigUInt' },
  feeMillionth: { type: 'uint24' },
  multMaxAge: { type: 'uint32' },
  multUpdateTime: { type: 'uint32' },
  isLocked: { type: 'uint8' },
} as const)

export class ObricRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Obric,
    fields: obricSchema,
  }

  xK: bigint
  k: bigint
  multMaxAge: number
  multUpdateTime: number
  isLocked: boolean
  feeMillionth: bigint

  constructor(public cfg: InferConfigFromSchema<typeof obricSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      Number(cfg.feeMillionth) / 1_000_000,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      routeGasEstimates.OBRIC_BUY,
      routeGasEstimates.OBRIC_SELL,
    )
    this.xK = cfg.xK
    this.k = cfg.k
    this.multMaxAge = cfg.multMaxAge
    this.multUpdateTime = cfg.multUpdateTime
    this.isLocked = cfg.isLocked === 1
    this.feeMillionth = BigInt(cfg.feeMillionth)
  }

  readonly serializationSchema = ObricRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof obricSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      xK: this.xK,
      k: this.k,
      feeMillionth: Number(this.feeMillionth),
      multMaxAge: this.multMaxAge,
      multUpdateTime: this.multUpdateTime,
      isLocked: this.isLocked ? 1 : 0,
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
    const cfg = deserializeToPoolSchema(ctx, obricSchema)
    return new ObricRPool(cfg)
  }

  updateState(state: ObricState) {
    this.reserve0 = state.reserveX
    this.reserve1 = state.reserveY
    this.xK = state.currentXK
    this.k = state.K
    this.feeMillionth = state.feeMillionth
    this.multMaxAge = Number(state.multMaxAge)
    this.multUpdateTime = Number(state.multUpdateTime)
    this.isLocked = state.isLocked
    // Update config for serialization
    this.cfg.reserve0 = state.reserveX
    this.cfg.reserve1 = state.reserveY
    this.cfg.xK = state.currentXK
    this.cfg.k = state.K
    this.cfg.feeMillionth = Number(state.feeMillionth)
    this.cfg.multMaxAge = Number(state.multMaxAge)
    this.cfg.multUpdateTime = Number(state.multUpdateTime)
    this.cfg.isLocked = state.isLocked ? 1 : 0
  }

  private isPriceOld() {
    return Date.now() / 1000 - this.multUpdateTime > this.multMaxAge
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.isPriceOld() || this.isLocked) {
      throw new LockedPoolError(this.uniqueID(), 'Obric: pool locked')
    }

    const amountInB = BigInt(Math.floor(amountIn))
    const yK = this.k / this.xK

    const currentLK = direction ? this.xK : yK
    const currentRK = direction ? yK : this.xK

    const newLK = currentLK + amountInB
    const newRK = this.k / newLK

    const outputBeforeFeeR = currentRK - newRK
    const currentR = direction ? this.reserve1 : this.reserve0

    if (outputBeforeFeeR > currentR) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Obric: Insufficient liquidity',
      )
    }

    const feeR = (outputBeforeFeeR * this.feeMillionth) / 1_000_000n
    const outputR = outputBeforeFeeR - feeR

    return {
      out: Number(outputR),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.isPriceOld() || this.isLocked) {
      throw new LockedPoolError(this.uniqueID(), 'Obric: pool locked')
    }

    const amountOutB = BigInt(Math.floor(amountOut))
    const outputPlusFee =
      (amountOutB * 1_000_000n) / (1_000_000n - this.feeMillionth)
    const currentYK = this.k / this.xK

    const currentLK = direction ? this.xK : currentYK
    const currentRK = direction ? currentYK : this.xK

    const newRK = currentRK - outputPlusFee
    const newLK = this.k / newRK

    const inputAmt = newLK - currentLK
    const currentR = direction ? this.reserve1 : this.reserve0

    if (amountOutB > currentR) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Obric: Insufficient liquidity',
      )
    }

    return {
      inp: Number(inputAmt),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const x = Number(this.xK)
    const k = Number(this.k)
    const y = k / x

    return direction ? y / x : x / y
  }

  override uniqueID(): string {
    return `obric-${this.address}`
  }
}
