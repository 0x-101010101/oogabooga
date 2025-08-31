import JSBI from 'jsbi'
import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import InsufficientSwapAmount from '../error/LowSwapAmount.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import type { CLTick } from './CLPool.js'
import { iZiSwapPool } from './izumi/swapQuery/iZiSwapPool.js'
import { LogPowMath } from './izumi/swapQuery/library/LogPowMath.js'
import type { Orders } from './izumi/swapQuery/library/Orders.js'
import type { SwapQuery } from './izumi/swapQuery/library/State.js'
import { SwapX2YModule } from './izumi/swapQuery/swapX2YModule.js'
import { SwapY2XModule } from './izumi/swapQuery/swapY2XModule.js'
import { RPool, TYPICAL_MINIMAL_LIQUIDITY } from './RPool.js'
import { PoolType, type RToken } from './types'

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

export class IzumiPool extends RPool {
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
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    point: number,
    liquidity: bigint,
    liquidityX: bigint,
    sqrtPriceX96: bigint,
    points: CLTick[],
    pointDelta: number,
    limitOrdersX: LimitOrder[],
    limitOrdersY: LimitOrder[],
  ) {
    super(
      address,
      token0,
      token1,
      fee,
      reserve0,
      reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      routeGasEstimates.IZUMI_BUY,
      routeGasEstimates.IZUMI_SELL,
    )

    this.points = points
    this.pointDelta = pointDelta
    this.limitOrdersX = limitOrdersX
    this.limitOrdersY = limitOrdersY

    if (address !== undefined) {
      // if ((this.points[0] as CLTick).index > CL_MIN_POINT)
      //   this.points.unshift({ index: CL_MIN_POINT, DLiquidity: ZERO })
      // if ((this.points[this.points.length - 1] as CLTick).index < CL_MAX_POINT)
      //   this.points.push({ index: CL_MAX_POINT, DLiquidity: ZERO })

      this.liquidity = liquidity
      this.liquidityX = liquidityX
      this.sqrtPriceX96 = sqrtPriceX96
      this.nearestPoint = point
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
      this.liquidityX = undefined as unknown as bigint
      this.sqrtPriceX96 = undefined as unknown as bigint
      this.nearestPoint = 0
    }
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
