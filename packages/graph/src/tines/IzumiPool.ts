import JSBI from 'jsbi'
import LowLiquidityError from '../error/LowLiquidityError.js'
import InsufficientSwapAmount from '../error/LowSwapAmount.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { PoolTypeIndex } from '../router/PoolBinarySerialization.js'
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
import type { CLTick } from './CLPool.js'
import { iZiSwapPool } from './izumi/swapQuery/iZiSwapPool.js'
import { LogPowMath } from './izumi/swapQuery/library/LogPowMath.js'
import type { Orders } from './izumi/swapQuery/library/Orders.js'
import type { SwapQuery } from './izumi/swapQuery/library/State.js'
import { SwapX2YModule } from './izumi/swapQuery/swapX2YModule.js'
import { SwapY2XModule } from './izumi/swapQuery/swapY2XModule.js'
import { RPool, TYPICAL_MINIMAL_LIQUIDITY } from './RPool.js'
import { PoolType } from './types.js'

const CL_MAX_POINT = +800000
const CL_MIN_POINT = -800000

//const BASE_GAS_CONSUMPTION = 70_000
//const STEP_GAS_CONSUMPTION = 40_000

// const ZERO = 0n

const two96 = 2 ** 96

//LiquiditySnapshot function return values
export interface LimitOrderStruct {
  sellingX: bigint
  earnY: bigint
  accEarnY: bigint
  sellingY: bigint
  earnX: bigint
  accEarnX: bigint
}

//we can keep track through the index(point)
export interface LimitOrder {
  index: number // point
  //order: LimitOrderStruct
  sellingToken: bigint
}

const izumiSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  fee: { type: 'uint24_univ2' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  nearestPoint: { type: 'int24' },
  liquidity: { type: 'bigUInt' },
  liquidityX: { type: 'bigUInt' },
  sqrtPriceX96: { type: 'bigUInt' },
  pointDelta: { type: 'uint24' },
} as const)

export type IzumiPoolConfig = InferConfigFromSchema<typeof izumiSchema> & {
  points: CLTick[]
  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]
  point?: number
}

export class IzumiPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Izumi,
    fields: izumiSchema,
  }

  liquidity: bigint
  liquidityX: bigint
  sqrtPriceX96: bigint
  nearestPoint: number
  points: CLTick[]
  pointDelta: number
  // limit Order points
  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]

  /// @param address The address of the pool
  /// @param token0 The first token of the pool
  /// @param token1 The secons token of the pool
  /// @param fee Pool's fee in fractions of 1. fee=0.003 means 0.3%
  /// @param reserve0 Pool's reserve of token0 - await token0.balanceOf(pool.address)
  /// @param reserve1 Pool's reserve of token1 - await token1.balanceOf(pool.address)
  /// @param point Currenct pool point - (await pool.slot0())[1]
  /// @param liquidity Current pool liquidity - await pool.liquidity()
  /// @param sqrtPriceX96 Square root of the current pool price multiplied 2^96 - (await pool.slot0())[0]
  /// @param points The list of all initialized points, sorted by index from low ho high
  constructor(public cfg: IzumiPoolConfig) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      cfg.fee,
      cfg.reserve0,
      cfg.reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      routeGasEstimates.IZUMI_BUY,
      routeGasEstimates.IZUMI_SELL,
    )

    this.points = cfg.points
    this.pointDelta = cfg.pointDelta
    this.limitOrdersX = cfg.limitOrdersX
    this.limitOrdersY = cfg.limitOrdersY

    if (cfg.address !== undefined) {
      // if ((this.points[0] as CLTick).index > CL_MIN_POINT)
      //   this.points.unshift({ index: CL_MIN_POINT, DLiquidity: ZERO })
      // if ((this.points[this.points.length - 1] as CLTick).index < CL_MAX_POINT)
      //   this.points.push({ index: CL_MAX_POINT, DLiquidity: ZERO })

      this.liquidity = cfg.liquidity
      this.liquidityX = cfg.liquidityX
      this.sqrtPriceX96 = cfg.sqrtPriceX96
      this.nearestPoint = cfg.nearestPoint ?? cfg.point ?? 0
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
      this.liquidityX = undefined as unknown as bigint
      this.sqrtPriceX96 = undefined as unknown as bigint
      this.nearestPoint = 0
    }
  }

  serializationSchema = IzumiPool.schema as typeof IzumiPool.schema

  getSerializableValues() {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      fee: this.fee,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      nearestPoint: this.nearestPoint,
      liquidity: this.liquidity,
      liquidityX: this.liquidityX,
      sqrtPriceX96: this.sqrtPriceX96,
      pointDelta: this.pointDelta,
    } as InferConfigFromSchema<typeof izumiSchema>
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Handle arrays manually
    // points array
    ctx.stream.uint24(this.points.length)
    this.points.forEach((point) => {
      ctx.stream.int24(point.index)
      ctx.stream.bigInt(point.DLiquidity)
    })

    // limitOrdersX array
    ctx.stream.uint24(this.limitOrdersX.length)
    this.limitOrdersX.forEach((order) => {
      ctx.stream.int24(order.index)
      ctx.stream.bigInt(order.sellingToken)
    })

    // limitOrdersY array
    ctx.stream.uint24(this.limitOrdersY.length)
    this.limitOrdersY.forEach((order) => {
      ctx.stream.int24(order.index)
      ctx.stream.bigInt(order.sellingToken)
    })
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(ctx, izumiSchema) as IzumiPoolConfig

    // Handle arrays manually
    // points array
    const pointsLen = ctx.stream.uint24()
    const points: CLTick[] = new Array(pointsLen)
    for (let i = 0; i < pointsLen; ++i) {
      const index = ctx.stream.int24()
      const DLiquidity = ctx.stream.bigInt()
      points[i] = { index, DLiquidity }
    }
    cfg.points = points

    // limitOrdersX array
    const limitOrdersXLen = ctx.stream.uint24()
    const limitOrdersX: LimitOrder[] = new Array(limitOrdersXLen)
    for (let i = 0; i < limitOrdersXLen; ++i) {
      const index = ctx.stream.int24()
      const sellingToken = ctx.stream.bigInt()
      limitOrdersX[i] = { index, sellingToken }
    }
    cfg.limitOrdersX = limitOrdersX

    // limitOrdersY array
    const limitOrdersYLen = ctx.stream.uint24()
    const limitOrdersY: LimitOrder[] = new Array(limitOrdersYLen)
    for (let i = 0; i < limitOrdersYLen; ++i) {
      const index = ctx.stream.int24()
      const sellingToken = ctx.stream.bigInt()
      limitOrdersY[i] = { index, sellingToken }
    }
    cfg.limitOrdersY = limitOrdersY

    return new IzumiPool(cfg)
  }

  override poolType(): PoolType {
    return PoolType.Izumi
  }

  calcOutByIn(
    amountIn: number, // undecimal amount
    direction: boolean, // true if X2Y
  ): { out: number; gasSpent: number } {
    // offline query

    if (amountIn === 0)
      throw new InsufficientSwapAmount(this.uniqueID(), "Izumi: Can't swap 0")

    if (this.liquidity < this.minLiquidity) {
      throw new LowLiquidityError('Izumi', 'Low liquidity')
    }

    const swapQueryState = {
      sqrtPrice_96: JSBI.BigInt(this.sqrtPriceX96.toString()),
      currentPoint: this.nearestPoint,
      liquidity: JSBI.BigInt(this.liquidity.toString()),
      liquidityX: JSBI.BigInt(this.liquidityX.toString()),
    } as SwapQuery.State

    // in the above code, liquidityDeltaPoint is an strict ascending array of points where liquidity changed cross that point from left to right.
    // and liquidity[i] is liquidity value at liquidityDeltaPoint[i]
    // TODO: change into arrays at the start
    const liquidity = this.points.map((e) =>
      JSBI.BigInt(Number(e.DLiquidity).toString()),
    )
    const liquidityDeltaPoint = this.points.map((e) => e.index)

    const sellingX = this.limitOrdersX.map((e) =>
      JSBI.BigInt(e.sellingToken.toString()),
    )
    const sellingXPoint = this.limitOrdersX.map((e) => e.index)
    const sellingY = this.limitOrdersY.map((e) =>
      JSBI.BigInt(e.sellingToken.toString()),
    )
    const sellingYPoint = this.limitOrdersY.map((e) => e.index)
    const orders: Orders.Orders = {
      liquidity,
      liquidityDeltaPoint,
      sellingX,
      sellingXPoint,
      sellingY,
      sellingYPoint,
    }

    const sqrtRate_96 = LogPowMath.getSqrtPrice(1)
    const pool = new iZiSwapPool(
      swapQueryState,
      orders,
      sqrtRate_96,
      this.pointDelta,
      this.fee,
    )

    if (direction) {
      const minLimitOrderPoint = this.limitOrdersX.at(0)?.index ?? CL_MAX_POINT
      const minLiquidityPoint = this.points.at(0)?.index ?? CL_MAX_POINT
      const lowPt = Math.min(minLimitOrderPoint, minLiquidityPoint)

      if (lowPt > swapQueryState.currentPoint)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Iz: No liquidity in this direction',
        )

      const { amountY } = SwapX2YModule.swapX2Y(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        lowPt,
      )
      if (JSBI.EQ(amountY, 0))
        throw new InsufficientSwapAmount(this.uniqueID(), 'Izumi')

      return {
        out: JSBI.toNumber(amountY),
        gasSpent: this.swapGasCostBuy,
      }
    } else {
      const maxLimitOrderPoint = this.limitOrdersX.at(-1)?.index ?? CL_MIN_POINT
      const maxLiquidityPoint = this.points.at(-1)?.index ?? CL_MIN_POINT
      const highPt = Math.max(maxLimitOrderPoint, maxLiquidityPoint)

      if (highPt < swapQueryState.currentPoint)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Iz: No liquidity in this direction',
        )

      const { amountX } = SwapY2XModule.swapY2X(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        highPt,
      )
      if (JSBI.EQ(amountX, 0))
        throw new InsufficientSwapAmount(this.uniqueID(), 'Izumi')

      return {
        out: JSBI.toNumber(amountX),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const amountInRounded =
      Math.floor(amountIn * (1 - this.fee)) / (1 - this.fee)
    return Math.floor(this.calcOutByIn(amountInRounded, direction).out)
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    // offline query
    // logger.info('calcInByOut', amountOut, direction)

    if (amountOut === 0)
      throw new InsufficientSwapAmount(this.uniqueID(), "Izumi: Can't swap 0")

    if (this.liquidity < this.minLiquidity)
      throw new LowLiquidityError('Izumi', 'Low liquidity')

    const swapQueryState = {
      sqrtPrice_96: JSBI.BigInt(this.sqrtPriceX96.toString()),
      currentPoint: this.nearestPoint,
      liquidity: JSBI.BigInt(this.liquidity.toString()),
      liquidityX: JSBI.BigInt(this.liquidityX.toString()),
    } as SwapQuery.State

    // in the above code, liquidityDeltaPoint is an strict ascending array of points where liquidity changed cross that point from left to right.
    // and liquidity[i] is liquidity value at liquidityDeltaPoint[i]
    const liquidity = this.points.map((e) =>
      JSBI.BigInt(e.DLiquidity.toString()),
    )
    const liquidityDeltaPoint = this.points.map((e) => e.index)

    const sellingX = this.limitOrdersX.map((e) =>
      JSBI.BigInt(e.sellingToken.toString()),
    )
    const sellingXPoint = this.limitOrdersX.map((e) => e.index)
    const sellingY = this.limitOrdersY.map((e) =>
      JSBI.BigInt(e.sellingToken.toString()),
    )
    const sellingYPoint = this.limitOrdersY.map((e) => e.index)
    const orders: Orders.Orders = {
      liquidity,
      liquidityDeltaPoint,
      sellingX,
      sellingXPoint,
      sellingY,
      sellingYPoint,
    }

    const sqrtRate_96 = LogPowMath.getSqrtPrice(1)
    const pool = new iZiSwapPool(
      swapQueryState,
      orders,
      sqrtRate_96,
      this.pointDelta,
      this.fee,
    )

    if (direction) {
      const minLimitOrderPoint = this.limitOrdersX.at(0)?.index ?? CL_MAX_POINT
      const minLiquidityPoint = this.points.at(0)?.index ?? CL_MAX_POINT
      const lowPt = Math.min(minLimitOrderPoint, minLiquidityPoint)

      if (lowPt > swapQueryState.currentPoint)
        throw new LowLiquidityError(
          this.uniqueID(),
          'Iz: No liquidity in this direction',
        )

      const { amountY } = SwapX2YModule.swapX2YDesireY(
        pool,
        JSBI.BigInt(Math.floor(amountOut)),
        lowPt,
      )
      if (JSBI.EQ(amountY, 0))
        throw new InsufficientSwapAmount(
          this.uniqueID(),
          'Izumi, low swap amount',
        )

      return {
        inp: JSBI.toNumber(amountY),
        gasSpent: this.swapGasCostBuy,
      } // to do: consider gas
    } else {
      const maxLimitOrderPoint = this.limitOrdersX.at(-1)?.index ?? CL_MIN_POINT
      const maxLiquidityPoint = this.points.at(-1)?.index ?? CL_MIN_POINT
      const highPt = Math.max(maxLimitOrderPoint, maxLiquidityPoint)

      if (highPt < swapQueryState.currentPoint) {
        throw new LowLiquidityError(
          this.uniqueID(),
          'Iz: No liquidity in this direction',
        )
      }

      const { amountX } = SwapY2XModule.swapY2XDesireX(
        pool,
        JSBI.BigInt(Math.floor(amountOut)),
        highPt,
      )
      if (JSBI.EQ(amountX, 0))
        throw new InsufficientSwapAmount(
          this.uniqueID(),
          'Izumi: low swap amount',
        )

      return {
        inp: JSBI.toNumber(amountX),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const currentPrice =
      Number.parseInt(this.sqrtPriceX96.toString(), 10) / two96
    const p = currentPrice * currentPrice
    return direction ? p : 1 / p
  }
}
