import LowLiquidityError from '../error/LowLiquidityError.js'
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
import { CL_MAX_TICK, CL_MIN_TICK, type CLTick } from './CLPool.js'
import { RPool, TYPICAL_MINIMAL_LIQUIDITY } from './RPool.js'
import { PoolType } from './types.js'

const ZERO = 0n
export const STEP_GAS_CONSUMPTION = 31_161

const univ3Schema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_univ2' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  nearestTick: { type: 'int24' },
  liquidity: { type: 'bigUInt' },
  sqrtPriceX96: { type: 'bigUInt' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
  stepGasCost: { type: 'uint24' },
} as const)

export type UniV3PoolConfig = InferConfigFromSchema<typeof univ3Schema> & {
  ticks: CLTick[]
  tick?: number
}

const c01 = BigInt('0xfffcb933bd6fad37aa2d162d1a594001')
const c02 = BigInt('0x100000000000000000000000000000000')
const c03 = BigInt('0xfff97272373d413259a46990580e213a')
const c04 = BigInt('0xfff2e50f5f656932ef12357cf3c7fdcc')
const c05 = BigInt('0xffe5caca7e10e4e61c3624eaa0941cd0')
const c06 = BigInt('0xffcb9843d60f6159c9db58835c926644')
const c07 = BigInt('0xff973b41fa98c081472e6896dfb254c0')
const c08 = BigInt('0xff2ea16466c96a3843ec78b326b52861')
const c09 = BigInt('0xfe5dee046a99a2a811c461f1969c3053')
const c10 = BigInt('0xfcbe86c7900a88aedcffc83b479aa3a4')
const c11 = BigInt('0xf987a7253ac413176f2b074cf7815e54')
const c12 = BigInt('0xf3392b0822b70005940c7a398e4b70f3')
const c13 = BigInt('0xe7159475a2c29b7443b29c7fa6e889d9')
const c14 = BigInt('0xd097f3bdfd2022b8845ad8f792aa5825')
const c15 = BigInt('0xa9f746462d870fdf8a65dc1f90e061e5')
const c16 = BigInt('0x70d869a156d2a1b890bb3df62baf32f7')
const c17 = BigInt('0x31be135f97d08fd981231505542fcfa6')
const c18 = BigInt('0x9aa508b5b7a84e1c677de54f3e99bc9')
const c19 = BigInt('0x5d6af8dedb81196699c329225ee604')
const c20 = BigInt('0x2216e584f5fa1ea926041bedfe98')
const c21 = BigInt('0x48a170391f7dc42444e8fa2')
const max256 = 2n ** 256n - 1n

// from CL implementation
function getSqrtRatioAtTick(tick: number): bigint {
  const absTick = Math.abs(tick)
  let ratio: bigint = (absTick & 0x1) !== 0 ? c01 : c02
  if ((absTick & 0x2) !== 0) ratio = (ratio * c03) >> 128n
  if ((absTick & 0x4) !== 0) ratio = (ratio * c04) >> 128n
  if ((absTick & 0x8) !== 0) ratio = (ratio * c05) >> 128n
  if ((absTick & 0x10) !== 0) ratio = (ratio * c06) >> 128n
  if ((absTick & 0x20) !== 0) ratio = (ratio * c07) >> 128n
  if ((absTick & 0x40) !== 0) ratio = (ratio * c08) >> 128n
  if ((absTick & 0x80) !== 0) ratio = (ratio * c09) >> 128n
  if ((absTick & 0x100) !== 0) ratio = (ratio * c10) >> 128n
  if ((absTick & 0x200) !== 0) ratio = (ratio * c11) >> 128n
  if ((absTick & 0x400) !== 0) ratio = (ratio * c12) >> 128n
  if ((absTick & 0x800) !== 0) ratio = (ratio * c13) >> 128n
  if ((absTick & 0x1000) !== 0) ratio = (ratio * c14) >> 128n
  if ((absTick & 0x2000) !== 0) ratio = (ratio * c15) >> 128n
  if ((absTick & 0x4000) !== 0) ratio = (ratio * c16) >> 128n
  if ((absTick & 0x8000) !== 0) ratio = (ratio * c17) >> 128n
  if ((absTick & 0x10000) !== 0) ratio = (ratio * c18) >> 128n
  if ((absTick & 0x20000) !== 0) ratio = (ratio * c19) >> 128n
  if ((absTick & 0x40000) !== 0) ratio = (ratio * c20) >> 128n
  if ((absTick & 0x80000) !== 0) ratio = (ratio * c21) >> 128n

  if (tick > 0) ratio = max256 / ratio
  // This divides by 1<<32 rounding up to go from a Q128.128 to a Q128.96.
  // We then downcast because we know the result always fits within 160 bits due to our tick input constraint.
  // We round up in the division so getTickAtSqrtRatio of the output price is always consistent.
  //sqrtPriceX96 = uint160((ratio >> 32) + (ratio % (1 << 32) == 0 ? 0 : 1));
  return ratio >> 32n
}

const two96 = 2 ** 96

export class UniV3Pool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Concentrated,
    fields: univ3Schema,
  }

  liquidity: bigint
  sqrtPriceX96: bigint
  nearestTick: number
  ticks: CLTick[]
  stepGasCost: number

  /// @param address The address of the pool
  /// @param token0 The first token of the pool
  /// @param token1 The secons token of the pool
  /// @param fee Pool's fee in fractions of 1. fee=0.003 means 0.3%
  /// @param reserve0 Pool's reserve of token0 - await token0.balanceOf(pool.address)
  /// @param reserve1 Pool's reserve of token1 - await token1.balanceOf(pool.address)
  /// @param tick Currenct pool tick - (await pool.slot0())[1]
  /// @param liquidity Current pool liquidity - await pool.liquidity()
  /// @param sqrtPriceX96 Square root of the current pool price multiplied 2^96 - (await pool.slot0())[0]
  /// @param ticks The list of all initialized ticks, sorted by index from low ho high
  constructor(public cfg: UniV3PoolConfig) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      cfg.fee,
      cfg.reserve0,
      cfg.reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      cfg.swapGasCostBuy,
      cfg.swapGasCostSell,
    )
    this.ticks = cfg.ticks
    this.stepGasCost = cfg.stepGasCost
    if (cfg.address !== undefined) {
      if (this.ticks.length === 0) {
        this.ticks.push({ index: CL_MIN_TICK, DLiquidity: ZERO })
        this.ticks.push({ index: CL_MAX_TICK, DLiquidity: ZERO })
      }
      if ((this.ticks[0] as CLTick).index > CL_MIN_TICK)
        this.ticks.unshift({ index: CL_MIN_TICK, DLiquidity: ZERO })
      if ((this.ticks[this.ticks.length - 1] as CLTick).index < CL_MAX_TICK)
        this.ticks.push({ index: CL_MAX_TICK, DLiquidity: ZERO })

      this.liquidity = cfg.liquidity
      this.sqrtPriceX96 = cfg.sqrtPriceX96
      this.nearestTick =
        cfg.nearestTick ?? this._findTickForPrice(cfg.tick ?? 0)
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
      this.sqrtPriceX96 = undefined as unknown as bigint
      this.nearestTick = 0
    }
  }

  serializationSchema = UniV3Pool.schema as typeof UniV3Pool.schema

  getSerializableValues() {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      fee: this.fee,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      nearestTick: this.nearestTick,
      liquidity: this.liquidity,
      sqrtPriceX96: this.sqrtPriceX96,
      swapGasCostBuy: this.swapGasCostBuy,
      swapGasCostSell: this.swapGasCostSell,
      stepGasCost: this.stepGasCost,
    } as InferConfigFromSchema<typeof univ3Schema>
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Handle ticks array manually
    ctx.stream.uint24(this.ticks.length)
    this.ticks.forEach((tick) => {
      ctx.stream.int24(tick.index)
      ctx.stream.bigInt(tick.DLiquidity)
    })
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(ctx, univ3Schema) as UniV3PoolConfig

    // Handle ticks array manually
    const ticksLen = ctx.stream.uint24()
    const ticks: CLTick[] = new Array(ticksLen)
    for (let i = 0; i < ticksLen; ++i) {
      const index = ctx.stream.int24()
      const DLiquidity = ctx.stream.bigInt()
      ticks[i] = { index, DLiquidity }
    }
    cfg.ticks = ticks

    return new UniV3Pool(cfg)
  }

  updateState(
    reserve0: bigint,
    reserve1: bigint,
    tick: number,
    liquidity: bigint,
    sqrtPriceX96: bigint,
  ) {
    this.updateReserves(reserve0, reserve1)
    this.liquidity = liquidity
    this.sqrtPriceX96 = sqrtPriceX96
    this.nearestTick = this._findTickForPrice(tick)
    // Update config for serialization (if cfg exists)
    if ('cfg' in this && this.cfg) {
      this.cfg.reserve0 = reserve0
      this.cfg.reserve1 = reserve1
      this.cfg.liquidity = liquidity
      this.cfg.sqrtPriceX96 = sqrtPriceX96
      this.cfg.nearestTick = this.nearestTick
    }
  }

  override poolType(): PoolType {
    return PoolType.Concentrated
  }

  _findTickForPrice(tick: number) {
    let a = 0
    let b = this.ticks.length
    while (b - a > 1) {
      const c = Math.floor((a + b) / 2)
      const ind = (this.ticks[c] as CLTick).index
      if (ind === tick) return c
      if (ind < tick) a = c
      else b = c
    }
    return a
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
    _throwIfOutOfLiquidity = true,
  ): { out: number; gasSpent: number } {
    let nextTickToCross = direction ? this.nearestTick : this.nearestTick + 1
    const currentPriceBI = this.sqrtPriceX96
    let currentPrice = Number.parseInt(currentPriceBI.toString(), 10) / two96
    let currentLiquidityBI = this.liquidity
    let outAmount = 0
    let input = amountIn * (1 - this.fee)

    let stepCounter = 0
    let startFlag = true
    while (input > 0) {
      if (nextTickToCross < 0 || nextTickToCross >= this.ticks.length) {
        // if (throwIfOutOfLiquidity) {
        //   logger.info('throwing for out of liquidity')
        //   throw new Error(`UniV3 OutOfLiquidity ${this.address}`)
        // } else
        return {
          out: outAmount,
          gasSpent:
            (direction ? this.swapGasCostBuy : this.swapGasCostSell) +
            this.stepGasCost, // dont multiply by counter here as no ticks crossed
        }
      }

      let nextTickPrice
      let priceDiff
      if (startFlag) {
        // Increasing precision at first step only - otherwise its too slow
        const nextTickPriceBI = getSqrtRatioAtTick(
          (this.ticks[nextTickToCross] as CLTick).index,
        )
        nextTickPrice = Number.parseInt(nextTickPriceBI.toString(), 10) / two96
        priceDiff =
          Number.parseInt((currentPriceBI - nextTickPriceBI).toString(), 10) /
          two96
        startFlag = false
      } else {
        nextTickPrice = Math.sqrt(
          1.0001 ** (this.ticks[nextTickToCross] as CLTick).index,
        )
        priceDiff = currentPrice - nextTickPrice
      }

      let output = 0
      const currentLiquidity = Number.parseInt(
        currentLiquidityBI.toString(),
        10,
      )

      if (direction) {
        const maxDx =
          (currentLiquidity * priceDiff) / currentPrice / nextTickPrice
        // logger.info(
        //   't',
        //   maxDx,
        //   this.nearestTick,
        //   nextTickToCross,
        //   currentLiquidity,
        //   priceDiff,
        //   currentPrice,
        //   nextTickPrice
        // )

        if (input <= maxDx) {
          output =
            (currentLiquidity * currentPrice * input) /
            (input + currentLiquidity / currentPrice)
          input = 0
        } else {
          output = currentLiquidity * priceDiff
          //currentPriceBI = nextTickPriceBI
          currentPrice = nextTickPrice
          input -= maxDx
          currentLiquidityBI =
            currentLiquidityBI -
            (this.ticks[nextTickToCross] as CLTick).DLiquidity
          nextTickToCross--
          if (nextTickToCross === 0) currentLiquidityBI = ZERO // Protection if we know not all ticks
        }
      } else {
        const maxDy = currentLiquidity * -priceDiff
        //logger.info('input, maxDy', input, maxDy)
        if (input <= maxDy) {
          output =
            input / currentPrice / (currentPrice + input / currentLiquidity)
          input = 0
        } else {
          output =
            (currentLiquidity * -priceDiff) / currentPrice / nextTickPrice
          //currentPriceBI = nextTickPriceBI
          currentPrice = nextTickPrice
          input -= maxDy
          currentLiquidityBI =
            currentLiquidityBI +
            (this.ticks[nextTickToCross] as CLTick).DLiquidity
          nextTickToCross++
          if (nextTickToCross === this.ticks.length - 1)
            currentLiquidityBI = ZERO // Protection if we know not all ticks
        }
      }

      outAmount += output
      ++stepCounter
      //logger.info('out', outAmount)
    }

    // Ensure there is sufficient liquidity before swapping
    if (direction) {
      if (outAmount > this.reserve1) {
        throw new LowLiquidityError(this.uniqueID(), 'UniV3: Low Liquidity')
      }
    } else {
      if (outAmount > this.reserve0) {
        throw new LowLiquidityError(this.uniqueID(), 'UniV3: Low Liquidity')
      }
    }

    return {
      out: outAmount,
      gasSpent:
        (direction ? this.swapGasCostBuy : this.swapGasCostSell) +
        stepCounter * this.stepGasCost,
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const amountInRounded =
      Math.floor(amountIn * (1 - this.fee)) / (1 - this.fee)
    return Math.floor(this.calcOutByIn(amountInRounded, direction, false).out)
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    let nextTickToCross = direction ? this.nearestTick : this.nearestTick + 1
    const currentPriceBI = this.sqrtPriceX96
    let currentPrice = Number.parseInt(currentPriceBI.toString(), 10) / two96
    let currentLiquidityBI = this.liquidity
    let input = 0
    let outBeforeFee = amountOut

    // Ensure there is sufficient liquidity before swapping
    if (direction) {
      if (amountOut > this.reserve1) {
        throw new LowLiquidityError(this.uniqueID(), 'UniV3: Low Liquidity')
      }
    } else {
      if (amountOut > this.reserve0) {
        throw new LowLiquidityError(this.uniqueID(), 'UniV3: Low Liquidity')
      }
    }

    let stepCounter = 0
    let startFlag = true
    while (outBeforeFee > 0) {
      if (nextTickToCross < 0 || nextTickToCross >= this.ticks.length)
        return {
          inp: Number.POSITIVE_INFINITY,
          gasSpent:
            (direction ? this.swapGasCostBuy : this.swapGasCostSell) +
            this.stepGasCost, // dont multiply by counter here as no ticks crossed
        }

      ++stepCounter
      let nextTickPrice
      let priceDiff
      if (startFlag) {
        // Increasing precision at first step only - otherwise its too slow
        const nextTickPriceBI = getSqrtRatioAtTick(
          (this.ticks[nextTickToCross] as CLTick).index,
        )
        nextTickPrice = Number.parseInt(nextTickPriceBI.toString(), 10) / two96
        priceDiff =
          Number.parseInt((currentPriceBI - nextTickPriceBI).toString(), 10) /
          two96
        startFlag = false
      } else {
        nextTickPrice = Math.sqrt(
          1.0001 ** (this.ticks[nextTickToCross] as CLTick).index,
        )
        priceDiff = currentPrice - nextTickPrice
      }

      // logger.info('L, P, tick, nextP', currentLiquidity,
      //     currentPrice, this.ticks[nextTickToCross].index, nextTickPrice);
      const currentLiquidity = Number.parseInt(
        currentLiquidityBI.toString(),
        10,
      )

      if (direction) {
        const maxDy = currentLiquidity * priceDiff
        //logger.info('input, maxDy', input, maxDy);
        if (outBeforeFee <= maxDy) {
          input +=
            outBeforeFee /
            currentPrice /
            (currentPrice - outBeforeFee / currentLiquidity)
          outBeforeFee = 0
        } else {
          input += (currentLiquidity * priceDiff) / currentPrice / nextTickPrice
          //currentPriceBI = nextTickPriceBI
          currentPrice = nextTickPrice
          outBeforeFee -= maxDy
          currentLiquidityBI =
            currentLiquidityBI -
            (this.ticks[nextTickToCross] as CLTick).DLiquidity
          nextTickToCross--
          if (nextTickToCross === 0) currentLiquidityBI = ZERO // Protection if we know not all ticks
        }
      } else {
        const maxDx =
          (currentLiquidity * -priceDiff) / currentPrice / nextTickPrice
        //logger.info('outBeforeFee, maxDx', outBeforeFee, maxDx);

        if (outBeforeFee <= maxDx) {
          input +=
            (currentLiquidity * currentPrice * outBeforeFee) /
            (currentLiquidity / currentPrice - outBeforeFee)
          outBeforeFee = 0
        } else {
          input += currentLiquidity * -priceDiff
          //currentPriceBI = nextTickPriceBI
          currentPrice = nextTickPrice
          outBeforeFee -= maxDx
          currentLiquidityBI =
            currentLiquidityBI +
            (this.ticks[nextTickToCross] as CLTick).DLiquidity
          nextTickToCross++
          if (nextTickToCross === this.ticks.length - 1)
            currentLiquidityBI = ZERO // Protection if we know not all ticks
        }
      }
    }

    return {
      inp: input / (1 - this.fee),
      gasSpent:
        (direction ? this.swapGasCostBuy : this.swapGasCostSell) +
        stepCounter * this.stepGasCost,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const currentPrice =
      Number.parseInt(this.sqrtPriceX96.toString(), 10) / two96
    const p = currentPrice * currentPrice
    return direction ? p : 1 / p
  }
}

const univ3DirectionalFeesSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  buyFee: { type: 'uint24_univ2' },
  sellFee: { type: 'uint24_univ2' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  nearestTick: { type: 'int24' },
  liquidity: { type: 'bigUInt' },
  sqrtPriceX96: { type: 'bigUInt' },
  swapGasCostBuy: { type: 'uint24' },
  swapGasCostSell: { type: 'uint24' },
} as const)

export type UniV3DirectionalFeesPoolConfig = InferConfigFromSchema<
  typeof univ3DirectionalFeesSchema
> & {
  ticks: CLTick[]
  tick?: number
}

export class UniV3DirectionalFeesPool extends UniV3Pool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.ConcentratedDirectionalFees,
    fields: univ3DirectionalFeesSchema,
  }

  buyFee: number
  sellFee: number

  constructor(public directionalCfg: UniV3DirectionalFeesPoolConfig) {
    super({
      address: directionalCfg.address,
      token0: directionalCfg.token0,
      token1: directionalCfg.token1,
      fee: 0, // Setting to 0 purposefully so that we can assign fees on this class
      reserve0: directionalCfg.reserve0,
      reserve1: directionalCfg.reserve1,
      nearestTick: directionalCfg.nearestTick,
      liquidity: directionalCfg.liquidity,
      sqrtPriceX96: directionalCfg.sqrtPriceX96,
      swapGasCostBuy: directionalCfg.swapGasCostBuy,
      swapGasCostSell: directionalCfg.swapGasCostSell,
      stepGasCost: STEP_GAS_CONSUMPTION,
      ticks: directionalCfg.ticks,
      tick: directionalCfg.tick,
    })

    this.buyFee = directionalCfg.buyFee
    this.sellFee = directionalCfg.sellFee
  }

  // @ts-expect-error - Different schema type than base class, but serialize/deserialize handle it correctly
  override serializationSchema = UniV3DirectionalFeesPool.schema

  // @ts-expect-error - Different return type than base class, but serialize/deserialize handle it correctly
  override getSerializableValues() {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      buyFee: this.buyFee,
      sellFee: this.sellFee,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      nearestTick: this.nearestTick,
      liquidity: this.liquidity,
      sqrtPriceX96: this.sqrtPriceX96,
      swapGasCostBuy: this.swapGasCostBuy,
      swapGasCostSell: this.swapGasCostSell,
    } as InferConfigFromSchema<typeof univ3DirectionalFeesSchema>
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Handle ticks array manually
    ctx.stream.uint24(this.ticks.length)
    this.ticks.forEach((tick) => {
      ctx.stream.int24(tick.index)
      ctx.stream.bigInt(tick.DLiquidity)
    })
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(
      ctx,
      univ3DirectionalFeesSchema,
    ) as UniV3DirectionalFeesPoolConfig

    // Handle ticks array manually
    const ticksLen = ctx.stream.uint24()
    const ticks: CLTick[] = new Array(ticksLen)
    for (let i = 0; i < ticksLen; ++i) {
      const index = ctx.stream.int24()
      const DLiquidity = ctx.stream.bigInt()
      ticks[i] = { index, DLiquidity }
    }
    cfg.ticks = ticks

    return new UniV3DirectionalFeesPool(cfg)
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
    throwIfOutOfLiquidity?: boolean,
  ): { out: number; gasSpent: number } {
    const fee = direction ? this.buyFee : this.sellFee
    const inp = amountIn * (1 - fee)
    return super.calcOutByIn(inp, direction, throwIfOutOfLiquidity)
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const fee = direction ? this.buyFee : this.sellFee
    const { inp, gasSpent } = super.calcInByOut(amountOut, direction)
    return { inp: inp / (1 - fee), gasSpent }
  }
}
