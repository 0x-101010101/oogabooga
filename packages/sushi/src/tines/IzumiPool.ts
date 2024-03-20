import { State } from 'iziswap-sdk/lib/pool/types.js'
import { iZiSwapPool } from 'iziswap-sdk/lib/swapQuery/iZiSwapPool.js'
import { LogPowMath } from 'iziswap-sdk/lib/swapQuery/library/LogPowMath.js'
import { Orders } from 'iziswap-sdk/lib/swapQuery/library/Orders.js'
import { SwapQuery } from 'iziswap-sdk/lib/swapQuery/library/State.js'
import { SwapX2YModule } from 'iziswap-sdk/lib/swapQuery/swapX2YModule.js'
import { SwapY2XModule } from 'iziswap-sdk/lib/swapQuery/swapY2XModule.js'
import JSBI from 'jsbi'
import { Address } from 'viem'

import { CLTick } from './CLPool.js'
import {
  PoolType,
  RPool,
  RToken,
  TYPICAL_MINIMAL_LIQUIDITY,
  TYPICAL_SWAP_GAS_COST,
} from './RPool.js'


const CL_MAX_TICK = +800000
const CL_MIN_TICK = -800000

//const BASE_GAS_CONSUMPTION = 70_000
//const STEP_GAS_CONSUMPTION = 40_000

// deprecated
// export interface LimitOrderStruct{
//   sellingX: bigint
//   earnY: bigint
//   accEarnY: bigint
//   sellingY: bigint
//   earnX: bigint
//   accEarnX: bigint
// }
//we can keep track through the index(point)

const ZERO = 0n

const two96 = 2 ** 96

//LiquiditySnapshot function return values
export interface LimitOrderStruct {
  sellingToken: bigint
  earnY: bigint
  accEarnY: bigint
  sellingY: bigint
  earnX: bigint
  accEarnX: bigint
}

//we can keep track through the index(point)
export interface LimitOrder {
  index: number
  //order: LimitOrderStruct
  sellingToken: bigint
}

export class IzumiPool extends RPool {
  liquidity: bigint
  sqrtPriceX96: bigint
  nearestTick: number
  ticks: CLTick[]
  pointDelta: number
  // limit Order ticks
  limitOrdersX: LimitOrder[]
  limitOrdersY: LimitOrder[]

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
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    reserve1: bigint,
    tick: number,
    liquidity: bigint,
    sqrtPriceX96: bigint,
    ticks: CLTick[],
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

    this.ticks = ticks
    this.pointDelta = pointDelta

    if (address !== undefined) {
      if (this.ticks.length === 0) {
        this.ticks.push({ index: CL_MIN_TICK, DLiquidity: ZERO })
        this.ticks.push({ index: CL_MAX_TICK, DLiquidity: ZERO })
      }
      if ((this.ticks[0] as CLTick).index > CL_MIN_TICK)
        this.ticks.unshift({ index: CL_MIN_TICK, DLiquidity: ZERO })
      if ((this.ticks[this.ticks.length - 1] as CLTick).index < CL_MAX_TICK)
        this.ticks.push({ index: CL_MAX_TICK, DLiquidity: ZERO })

      this.liquidity = liquidity
      this.sqrtPriceX96 = sqrtPriceX96
      this.nearestTick = tick
    } else {
      // for deserialization
      this.liquidity = undefined as unknown as bigint
      this.sqrtPriceX96 = undefined as unknown as bigint
      this.nearestTick = 0
    }

    this.limitOrdersX = limitOrdersX
    this.limitOrdersY = limitOrdersY
    if (address !== undefined) {
      if (this.ticks.length === 0) {
        this.limitOrdersX.push({ index: CL_MIN_TICK, sellingToken: ZERO })
        this.limitOrdersX.push({ index: CL_MAX_TICK, sellingToken: ZERO })
        this.limitOrdersY.push({ index: CL_MIN_TICK, sellingToken: ZERO })
        this.limitOrdersY.push({ index: CL_MAX_TICK, sellingToken: ZERO })
      }
      if ((this.limitOrdersX[0] as LimitOrder).index > CL_MIN_TICK)
        this.limitOrdersX.unshift({ index: CL_MIN_TICK, sellingToken: ZERO })
      if (
        (this.limitOrdersX[this.limitOrdersX.length - 1] as LimitOrder).index <
        CL_MAX_TICK
      )
        this.limitOrdersX.push({ index: CL_MAX_TICK, sellingToken: ZERO })
      // same for Y
      if ((this.limitOrdersY[0] as LimitOrder).index > CL_MIN_TICK)
        this.limitOrdersY.unshift({ index: CL_MIN_TICK, sellingToken: ZERO })
      if (
        (this.limitOrdersY[this.limitOrdersY.length - 1] as LimitOrder).index <
        CL_MAX_TICK
      )
        this.limitOrdersY.push({ index: CL_MAX_TICK, sellingToken: ZERO })
    }
  }

  //////
  // updateState(
  //   reserve0: bigint,
  //   reserve1: bigint,
  //   tick: number,
  //   liquidity: bigint,
  //   sqrtPriceX96: bigint,
  //   ordersLiquidity: bigint,
  // ) {
  //   this.updateReserves(reserve0, reserve1)
  //   this.liquidity = liquidity
  //   this.sqrtPriceX96 = sqrtPriceX96
  //   this.nearestTick = tick
  //   this.ordersLiquidity = ordersLiquidity
  // }

  override poolType(): PoolType {
    return PoolType.Izumi
  }


  //////
  // _findTickForPrice(tick: number) {
  //   let a = 0
  //   let b = this.ticks.length
  //   while (b - a > 1) {
  //     const c = Math.floor((a + b) / 2)
  //     const ind = (this.ticks[c] as CLTick).index
  //     if (ind === tick) return c
  //     if (ind < tick) a = c
  //     else b = c
  //   }
  //   return a
  // }

  calcOutByIn(
    amountIn: number, // undecimal amount
    direction: boolean, // true if X2Y
  ): { out: number; gasSpent: number } {
    // offline query
    console.log('calcOutByIn', amountIn, direction)

    const state = {
      sqrtPrice_96: this.sqrtPriceX96 as unknown as string,
      currentPoint: this.nearestTick,
      observationCurrentIndex: 0,
      observationQueueLen: 50,
      observationNextQueueLen: 50,
      liquidity: this.liquidity.toString(),
      liquidityX: this.reserve0.toString(),
    } as State
    const lowPt = state.currentPoint - 1500

    const swapQueryState: SwapQuery.State = {
      currentPoint: state.currentPoint,
      liquidity: JSBI.BigInt(state.liquidity),
      sqrtPrice_96: LogPowMath.getSqrtPrice(state.currentPoint),
      liquidityX: JSBI.BigInt(state.liquidityX),
    }

    // in the above code, liquidityDeltaPoint is an strict ascending array of points where liquidity changed cross that point from left to right.
    // and liquidity[i] is liquidity value at liquidityDeltaPoint[i]
    const liquidity = this.ticks.map((e) =>
      JSBI.BigInt(e.DLiquidity.toString()),
    )
    const liquidityDeltaPoint = this.ticks.map((e) => e.index)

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

    console.log("Orders:  ", orders)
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
      console.log('Starting here', direction)
      console.log("Pool: ", pool)
      result = SwapX2YModule.swapX2Y(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        lowPt,
      )
      console.log('calcOutByIn result', result, direction)
      return {
        out: Number(result.amountY.toString()),
        gasSpent: this.swapGasCost,
      } // to do: consider gas
    } else {
      console.log('Starting here', direction)
      console.log("Pool: ", pool)
      result = SwapY2XModule.swapY2X(
        pool,
        JSBI.BigInt(Math.floor(amountIn)),
        lowPt,
      )
      console.log('calcOutByIn result', result, direction)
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
    console.log('calcInByOut', amountOut, direction)

    const state = {
      sqrtPrice_96: this.sqrtPriceX96 as unknown as string,
      currentPoint: this.nearestTick,
      observationCurrentIndex: 0,
      observationQueueLen: 50,
      observationNextQueueLen: 50,
      liquidity: this.liquidity.toString(),
      liquidityX: this.reserve0.toString(),
    } as State
    const lowPt = state.currentPoint - 1500
    const highPt = state.currentPoint +1500

    const swapQueryState: SwapQuery.State = {
      currentPoint: state.currentPoint,
      liquidity: JSBI.BigInt(state.liquidity),
      sqrtPrice_96: LogPowMath.getSqrtPrice(state.currentPoint),
      liquidityX: JSBI.BigInt(state.liquidityX),
    }

    // in the above code, liquidityDeltaPoint is an strict ascending array of points where liquidity changed cross that point from left to right.
    // and liquidity[i] is liquidity value at liquidityDeltaPoint[i]
    const liquidity = this.ticks.map((e) =>
      JSBI.BigInt(e.DLiquidity.toString()),
    )
    const liquidityDeltaPoint = this.ticks.map((e) => e.index)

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
      this.fee ,
    )

    let result
    if (direction) {
      result = SwapX2YModule.swapX2YDesireY(pool, JSBI.BigInt(amountOut), lowPt)
      return {
        inp: Number(result.amountY.toString()),
        gasSpent: this.swapGasCost,
      } // to do: consider gas
    } else {
      result = SwapY2XModule.swapY2X(pool, JSBI.BigInt(amountOut), highPt)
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
