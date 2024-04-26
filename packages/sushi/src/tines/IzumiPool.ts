import { State } from 'iziswap-sdk/lib/pool/types.js'
import { iZiSwapPool } from 'iziswap-sdk/lib/swapQuery/iZiSwapPool.js'
import { LogPowMath } from 'iziswap-sdk/lib/swapQuery/library/LogPowMath.js'
import { Orders } from 'iziswap-sdk/lib/swapQuery/library/Orders.js'
import { SwapQuery } from 'iziswap-sdk/lib/swapQuery/library/State.js'
import { SwapX2YModule } from 'iziswap-sdk/lib/swapQuery/swapX2YModule.js'
import { SwapY2XModule } from 'iziswap-sdk/lib/swapQuery/swapY2XModule.js'
import JSBI from 'jsbi'
import { Address } from 'viem'

import LowLiquidityError from '../error/LowLiquidityError.js'
import { CLTick } from './CLPool.js'
import {
  PoolType,
  RPool,
  RToken,
  TYPICAL_MINIMAL_LIQUIDITY,
  TYPICAL_SWAP_GAS_COST,
} from './RPool.js'

const CL_MAX_POINT = +800000
const CL_MIN_POINT = -800000

//const BASE_GAS_CONSUMPTION = 70_000
//const STEP_GAS_CONSUMPTION = 40_000

const ZERO = 0n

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
      TYPICAL_SWAP_GAS_COST,
    )

    this.points = points
    this.pointDelta = pointDelta
    this.limitOrdersX = limitOrdersX
    this.limitOrdersY = limitOrdersY

    if (address !== undefined) {
      if (this.points.length === 0) {
        this.points.push({ index: CL_MIN_POINT, DLiquidity: ZERO })
        this.points.push({ index: CL_MAX_POINT, DLiquidity: ZERO })
      }
      if ((this.points[0] as CLTick).index > CL_MIN_POINT)
        this.points.unshift({ index: CL_MIN_POINT, DLiquidity: ZERO })
      if ((this.points[this.points.length - 1] as CLTick).index < CL_MAX_POINT)
        this.points.push({ index: CL_MAX_POINT, DLiquidity: ZERO })

      this.liquidity = liquidity
      this.sqrtPriceX96 = sqrtPriceX96
      this.nearestPoint = point

      if (this.limitOrdersX.length === 0) {
        this.limitOrdersX.push({ index: CL_MIN_POINT, sellingToken: ZERO })
        this.limitOrdersX.push({ index: CL_MAX_POINT, sellingToken: ZERO })
      }
      if (this.limitOrdersY.length === 0) {
        this.limitOrdersY.push({ index: CL_MIN_POINT, sellingToken: ZERO })
        this.limitOrdersY.push({ index: CL_MAX_POINT, sellingToken: ZERO })
      }
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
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
    // console.log('calcOutByIn', amountIn, direction)

    if (amountIn < this.minLiquidity) {
      throw new LowLiquidityError('Izumi', 'Low liquidity')
    }

    const state = {
      sqrtPrice_96: this.sqrtPriceX96 as unknown as string,
      currentPoint: this.nearestPoint,
      observationCurrentIndex: 0,
      observationQueueLen: 50,
      observationNextQueueLen: 50,
      liquidity: this.liquidity.toString(),
      liquidityX: this.reserve0.toString(),
    } as State
    const lowPt = Math.max(
      this.limitOrdersY.at(0)?.index || state.currentPoint,
      this.points.at(0)?.index || state.currentPoint,
    )
    const highPt = Math.min(
      this.limitOrdersX.at(-1)?.index || state.currentPoint,
      this.points.at(-1)?.index || state.currentPoint,
    )

    const swapQueryState: SwapQuery.State = {
      currentPoint: state.currentPoint,
      liquidity: JSBI.BigInt(state.liquidity),
      sqrtPrice_96: LogPowMath.getSqrtPrice(state.currentPoint),
      liquidityX: JSBI.BigInt(state.liquidityX),
    }

    // in the above code, liquidityDeltaPoint is an strict ascending array of points where liquidity changed cross that point from left to right.
    // and liquidity[i] is liquidity value at liquidityDeltaPoint[i]
    // TODO: change into arrays at the start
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

    let result
    if (direction) {
      // console.log('Starting here', direction)
      // console.log('Pool: ', pool)
      result = SwapX2YModule.swapX2Y(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        lowPt,
      )
      // console.log('calcOutByIn result', result, direction)
      return {
        out: Number(result.amountY.toString()),
        gasSpent: this.swapGasCost,
      } // to do: consider gas
    } else {
      result = SwapY2XModule.swapY2X(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        highPt,
      )
      // console.log('calcOutByIn result', result, direction)
      return {
        out: Number(result.amountX.toString()),
        gasSpent: this.swapGasCost,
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
    // console.log('calcInByOut', amountOut, direction)

    if (amountOut < this.minLiquidity) {
      throw new LowLiquidityError('Izumi', 'Low liquidity')
    }

    const state = {
      sqrtPrice_96: this.sqrtPriceX96 as unknown as string,
      currentPoint: this.nearestPoint,
      observationCurrentIndex: 0,
      observationQueueLen: 50,
      observationNextQueueLen: 50,
      liquidity: this.liquidity.toString(),
      liquidityX: this.reserve0.toString(),
    } as State
    const lowPt = Math.max(
      this.limitOrdersY.at(0)?.index || state.currentPoint,
      this.points.at(0)?.index || state.currentPoint,
    )
    const highPt = Math.min(
      this.limitOrdersX.at(-1)?.index || state.currentPoint,
      this.points.at(-1)?.index || state.currentPoint,
    )

    const swapQueryState: SwapQuery.State = {
      currentPoint: state.currentPoint,
      liquidity: JSBI.BigInt(state.liquidity),
      sqrtPrice_96: LogPowMath.getSqrtPrice(state.currentPoint),
      liquidityX: JSBI.BigInt(state.liquidityX),
    }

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

    let result
    if (direction) {
      result = SwapX2YModule.swapX2YDesireY(
        pool,
        JSBI.BigInt(Math.floor(amountOut)),
        lowPt,
      )
      return {
        inp: Number(result.amountY.toString()),
        gasSpent: this.swapGasCost,
      } // to do: consider gas
    } else {
      result = SwapY2XModule.swapY2XDesireX(
        pool,
        JSBI.BigInt(Math.floor(amountOut)),
        highPt,
      )
      return {
        inp: Number(result.amountX.toString()),
        gasSpent: this.swapGasCost,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const currentPrice = parseInt(this.sqrtPriceX96.toString()) / two96
    const p = currentPrice * currentPrice
    return direction ? p : 1 / p
  }
}
