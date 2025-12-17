import { routeGasEstimates } from '../../../router'
import { PoolTypeIndex } from '../../../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../../../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../../../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../../serializer/types.js'
import { KhypeError } from '../../kHype/error'
import { RPool } from '../../RPool'
import { ValantisError } from '../error'
import type { ValantisKHypeState } from '../types'
import { ValantisPoolType } from '../types'

const valantisKHypeSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  amountToken1LendingPool: { type: 'bigUInt' },
  minThresholdToken1: { type: 'bigUInt' },
  maxThresholdToken1: { type: 'bigUInt' },
  totalStaked: { type: 'bigUInt' },
  totalClaimed: { type: 'bigUInt' },
  totalSlashing: { type: 'bigUInt' },
  totalRewards: { type: 'bigUInt' },
  totalSupply: { type: 'bigUInt' },
} as const)

export class ValantisKHypeRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Valantis,
    fields: valantisKHypeSchema,
  }

  readonly cfg: Omit<ValantisKHypeState, 'isRebaseTokenPool'>

  readonly ONE_ETHER = 10n ** 18n
  readonly MAX_SWAP_FEE_IN_BIPS = 10_000n
  readonly numStepsToken0FeeCurve: bigint

  constructor(cfg: Omit<ValantisKHypeState, 'isRebaseTokenPool'>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      routeGasEstimates.VALANTIS_BUY,
      routeGasEstimates.VALANTIS_SELL,
    )
    this.cfg = cfg
    this.numStepsToken0FeeCurve = BigInt(cfg.feeStepsBitwise.length)
  }

  readonly serializationSchema = ValantisKHypeRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof valantisKHypeSchema> {
    return {
      address: this.cfg.address,
      token0: this.cfg.token0,
      token1: this.cfg.token1,
      reserve0: this.cfg.reserve0,
      reserve1: this.cfg.reserve1,
      amountToken1LendingPool: this.cfg.amountToken1LendingPool,
      minThresholdToken1: this.cfg.minThresholdToken1,
      maxThresholdToken1: this.cfg.maxThresholdToken1,
      totalStaked: this.cfg.totalStaked,
      totalClaimed: this.cfg.totalClaimed,
      totalSlashing: this.cfg.totalSlashing,
      totalRewards: this.cfg.totalRewards,
      totalSupply: this.cfg.totalSupply,
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Write valantisPoolType
    ctx.stream.uint8(ValantisPoolType.kHype)

    // Manual serialization for feeStepsBitwise array
    ctx.stream.uint16(this.cfg.feeStepsBitwise.length)
    this.cfg.feeStepsBitwise.forEach((fee) => {
      ctx.stream.uint16(fee)
    })
  }

  static deserialize(ctx: DeserializationContext): ValantisKHypeRPool {
    const cfg = deserializeToPoolSchema(ctx, valantisKHypeSchema)

    // Read valantisPoolType (should be kHype)
    const typeTag = ctx.stream.uint8()
    if (typeTag !== ValantisPoolType.kHype) {
      throw new Error(
        `Expected ValantisPoolType.kHype (${ValantisPoolType.kHype}), got ${typeTag}`,
      )
    }

    // Manual deserialization for feeStepsBitwise array
    const feeLen = ctx.stream.uint16()
    const feeStepsBitwise: number[] = new Array(feeLen)
    for (let i = 0; i < feeLen; ++i) {
      feeStepsBitwise[i] = ctx.stream.uint16()
    }

    return new ValantisKHypeRPool({
      valantisPoolType: ValantisPoolType.kHype,
      ...cfg,
      feeStepsBitwise,
    })
  }

  private exchangeRatio(): bigint {
    if (this.cfg.totalSupply === 0n) return this.ONE_ETHER

    const totalHYPE =
      this.cfg.totalStaked +
      this.cfg.totalRewards -
      this.cfg.totalClaimed -
      this.cfg.totalSlashing

    return this.mulDiv(totalHYPE, this.ONE_ETHER, this.cfg.totalSupply)
  }

  private convertToToken1(amountToken0: bigint): bigint {
    const r = this.exchangeRatio()
    return this.mulDiv(amountToken0, r, this.ONE_ETHER)
  }

  private convertToToken0(amountToken1: bigint): bigint {
    const r = this.exchangeRatio()
    if (r === 0n) return 0n
    return this.mulDiv(amountToken1, this.ONE_ETHER, r)
  }

  private feeBipsEffective(amountIn: bigint, direction: boolean): bigint {
    if (!direction) return 0n

    const BIPS = this.MAX_SWAP_FEE_IN_BIPS
    const cfg = this.cfg
    const minT1 = cfg.minThresholdToken1
    const maxT1 = cfg.maxThresholdToken1
    if (minT1 === 0n) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisKHype.feeBipsEffectiveKHype fee: minThresholdToken1 is zero',
      )
    }
    if (maxT1 === 0n) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisKHype.feeBipsEffectiveKHype fee: maxThresholdToken1 is zero',
      )
    }
    if (maxT1 <= minT1) {
      throw new ValantisError(
        this.uniqueID(),
        'ValantisKHype.feeBipsEffectiveKHype KHype fee: invalid thresholds',
      )
    }

    const reserve1Total = this.reserve1 + cfg.amountToken1LendingPool
    const expectedToken1Out = this.convertToToken1(amountIn)

    const amount1AfterSwap =
      reserve1Total > expectedToken1Out ? reserve1Total - expectedToken1Out : 0n

    const steps = cfg.feeStepsBitwise
    const N = BigInt(steps.length)

    if (N === 0n) {
      throw new ValantisError(
        this.uniqueID(),
        'KHype fee: empty feeStepsBitwise',
      )
    }

    let feeBase: bigint
    if (amount1AfterSwap > maxT1) {
      feeBase = BigInt(steps[0]!)
    } else {
      const num = (maxT1 - amount1AfterSwap) * N
      const den = maxT1 - minT1
      const tick = den === 0n ? 0n : num / den
      feeBase = BigInt(steps[Number(tick >= N ? N - 1n : tick)]!)
    }

    if (feeBase >= BIPS) {
      throw new ValantisError(this.uniqueID(), 'KHype fee: base fee >= 100%')
    }
    return (BIPS * feeBase) / (BIPS - feeBase)
  }

  private amountAfterFee(amountIn: bigint, direction: boolean): bigint {
    const feeEff = this.feeBipsEffective(amountIn, direction)
    return (
      (amountIn * this.MAX_SWAP_FEE_IN_BIPS) /
      (this.MAX_SWAP_FEE_IN_BIPS + feeEff)
    )
  }

  calcOutByIn(amountInNum: number, direction: boolean) {
    const amountIn = BigInt(Math.floor(amountInNum))

    if (direction) {
      const net = this.amountAfterFee(amountIn, true)
      const out = this.convertToToken1(net)
      if (out > this.reserve1) {
        throw new KhypeError(
          this.uniqueID(),
          'ValantisKHype: Insufficient Liquidity',
        )
      }
      return { out: Number(out), gasSpent: this.swapGasCostSell }
    } else {
      const out = this.convertToToken0(amountIn)
      if (out > this.reserve0) {
        throw new KhypeError(
          this.uniqueID(),
          'ValantisKHype: Insufficient Liquidity',
        )
      }
      return { out: Number(out), gasSpent: this.swapGasCostSell }
    }
  }

  calcInByOut(amountOutNum: number, direction: boolean) {
    const wantOut = BigInt(Math.floor(amountOutNum))

    if (direction) {
      if (wantOut > this.reserve1) {
        throw new KhypeError(
          this.uniqueID(),
          'ValantisKHype: Insufficient Liquidity',
        )
      }
      const netNeeded = this.ceilMulDiv(
        wantOut,
        this.ONE_ETHER,
        this.exchangeRatio(),
      )

      let guess = netNeeded
      for (let i = 0; i < 3; i++) {
        const feeEff = this.feeBipsEffective(guess, true)
        const need = this.ceilMulDiv(
          netNeeded,
          this.MAX_SWAP_FEE_IN_BIPS + feeEff,
          this.MAX_SWAP_FEE_IN_BIPS,
        )
        if (need === guess) break
        guess = need
      }
      return { inp: Number(guess), gasSpent: this.swapGasCostSell }
    } else {
      if (wantOut > this.reserve0) {
        throw new KhypeError(
          this.uniqueID(),
          'ValantisKHype: Insufficient Liquidity',
        )
      }
      const r = this.exchangeRatio()
      const inp = this.ceilMulDiv(wantOut, r, this.ONE_ETHER)
      return { inp: Number(inp), gasSpent: this.swapGasCostSell }
    }
  }

  mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n)
      throw new ValantisError(
        this.uniqueID(),
        'ValantisRPool.mulDiv: Division by zero',
      )
    return (a * b + denominator) / denominator
  }

  ceilMulDiv(a: bigint, b: bigint, d: bigint): bigint {
    if (d === 0n)
      throw new ValantisError(
        this.uniqueID(),
        'ValantisRPool.ceilMulDiv: div by zero',
      )
    return (a * b + d - 1n) / d
  }

  totalAssets(): bigint {
    return this.reserve0
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const r = this.exchangeRatio()
    if (r === 0n) return 0

    const q = r / this.ONE_ETHER
    const rem = r % this.ONE_ETHER
    const rFloat = Number(q) + Number(rem) / 1e18

    if (rFloat === 0) return 0
    return direction ? rFloat : 1 / rFloat
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }

  override uniqueID(): string {
    return `valantis-khype-${this.address}`
  }
}
