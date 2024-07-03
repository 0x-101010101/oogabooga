import { iZiSwapPool } from 'iziswap-sdk/src/swapQuery/iZiSwapPool'
import { LogPowMath } from 'iziswap-sdk/src/swapQuery/library/LogPowMath'
import { MulDivMath } from 'iziswap-sdk/src/swapQuery/library/MulDivMath'
import { Orders } from 'iziswap-sdk/src/swapQuery/library/Orders'
import type { SwapQuery } from 'iziswap-sdk/src/swapQuery/library/State'
import { SwapMathX2Y } from 'iziswap-sdk/src/swapQuery/library/SwapMathX2Y'
import { Consts } from 'iziswap-sdk/src/swapQuery/library/consts'
import JSBI from 'jsbi'
import type { CLTick, LimitOrder } from 'sushi/tines'
import type { IzumiPoolSelfState } from './IzumiWatcher'
import type { WordLoadManager } from './IzumiWordLoadManager'

export function swapX2Y(
  _state: IzumiPoolSelfState,
  WordManager: WordLoadManager,
  blockNumber: JSBI,
  amount: JSBI,
  lowPt: number,
  fees: number,
  pd: number,
  points: CLTick[],
  limitOrdersX: LimitOrder[],
  limitOrdersY: LimitOrder[],
): IzumiPoolSelfState {
  const swapQueryState: SwapQuery.State = {
    currentPoint: _state.point,
    liquidity: JSBI.BigInt(_state.liquidity.toString()),
    sqrtPrice_96: LogPowMath.getSqrtPrice(_state.point),
    liquidityX: JSBI.BigInt(_state.reserve0.toString()),
  }

  const liquidity = points.map((e) => JSBI.BigInt(e.DLiquidity.toString()))
  const liquidityDeltaPoint = points.map((e) => e.index)

  const sellingX = limitOrdersX.map((e) =>
    JSBI.BigInt(e.sellingToken.toString()),
  )
  const sellingXPoint = limitOrdersX.map((e) => e.index)
  const sellingY = limitOrdersY.map((e) =>
    JSBI.BigInt(e.sellingToken.toString()),
  )
  const sellingYPoint = limitOrdersY.map((e) => e.index)
  const orders: Orders.Orders = {
    liquidity,
    liquidityDeltaPoint,
    sellingX,
    sellingXPoint,
    sellingY,
    sellingYPoint,
  }

  const sqrtRate96 = LogPowMath.getSqrtPrice(1)
  const pool = new iZiSwapPool(swapQueryState, orders, sqrtRate96, pd, fees)

  const state: IzumiPoolSelfState = {
    liquidity: BigInt(0),
    reserve0: BigInt(0),
    reserve1: BigInt(0),
    point: 0,
    sqrtPriceX96: BigInt(0),
    blockNumber: 0,
  }

  lowPt = Math.max(lowPt, pool.leftMostPt)
  // swapQueryInvariant(Orders.coverLowPoint(pool.orders, lowPt), SwapQueryErrCode.LOWPT_OVER_ORDER_RANGE_ERROR)
  let amountX = Consts.ZERO
  let amountY = Consts.ZERO
  const st = pool.state

  // const currFeeScaleX_128 = st.feeScaleX_128
  // const currFeeScaleY_128 = st.feeScaleY_128
  let finished = false
  const sqrtRate_96 = pool.sqrtRate_96
  const pointDelta = pool.pointDelta
  let currentCursor = Orders.findLeftCursor(pool.orders, st.currentPoint)

  const fee = JSBI.BigInt(pool.fee)
  const feeRemain = JSBI.BigInt(1e6 - pool.fee)

  while (lowPt <= st.currentPoint && !finished) {
    // clear limit order first
    if (currentCursor.isLimitOrderPoint) {
      const amountNoFee = MulDivMath.mulDivFloor(
        amount,
        feeRemain,
        Consts.ONE_M,
      )
      if (JSBI.greaterThan(amountNoFee, Consts.ZERO)) {
        const currY = pool.orders.sellingY[currentCursor.sellingIdx]
        const { costX, acquireY } = SwapMathX2Y.x2YAtPrice(
          amountNoFee,
          st.sqrtPrice_96,
          currY,
        )
        if (
          JSBI.lessThan(acquireY, currY) ||
          JSBI.greaterThanOrEqual(costX, amountNoFee)
        ) {
          finished = true
        }
        let feeAmount = Consts.ZERO
        if (JSBI.greaterThanOrEqual(costX, amountNoFee)) {
          feeAmount = JSBI.subtract(amount, costX)
        } else {
          feeAmount = MulDivMath.mulDivCeil(costX, fee, feeRemain)
        }

        const cost = JSBI.add(costX, feeAmount)
        amount = JSBI.subtract(amount, cost)
        amountX = JSBI.add(amountX, cost)
        amountY = JSBI.add(amountY, acquireY)

        WordManager.addLimitOrder(
          BigInt(blockNumber.toString()),
          st.currentPoint,
          -BigInt(acquireY.toString()),
          false,
        )
      } else {
        finished = true
      }
    }
    if (finished) {
      break
    }
    const searchStart = st.currentPoint - 1
    if (currentCursor.isLiquidityPoint) {
      const amountNoFee = MulDivMath.mulDivFloor(
        amount,
        feeRemain,
        Consts.ONE_M,
      )
      if (JSBI.greaterThan(amountNoFee, Consts.ZERO)) {
        if (JSBI.greaterThan(st.liquidity, Consts.ZERO)) {
          const retState = SwapMathX2Y.x2YRange(
            st,
            st.currentPoint,
            sqrtRate_96,
            amountNoFee,
          )
          finished = retState.finished
          let feeAmount = Consts.ZERO
          if (JSBI.greaterThanOrEqual(retState.costX, amountNoFee)) {
            feeAmount = JSBI.subtract(amount, retState.costX)
          } else {
            feeAmount = MulDivMath.mulDivCeil(retState.costX, fee, feeRemain)
          }
          const cost = JSBI.add(retState.costX, feeAmount)
          amountX = JSBI.add(amountX, cost)
          amountY = JSBI.add(amountY, retState.acquireY)
          amount = JSBI.subtract(amount, cost)
          st.currentPoint = retState.finalPt
          st.sqrtPrice_96 = retState.sqrtFinalPrice_96
          st.liquidityX = retState.liquidityX
        }
        if (!finished) {
          st.currentPoint--
          if (st.currentPoint < lowPt) {
            break
          }
          st.sqrtPrice_96 = LogPowMath.getSqrtPrice(st.currentPoint)
          currentCursor = Orders.findLeftFromCursor(
            pool.orders,
            currentCursor,
            st.currentPoint,
          )
          st.liquidity = pool.orders.liquidity[currentCursor.liquidityIdx]
          st.liquidityX = Consts.ZERO
        }
      }
    }
    if (finished || st.currentPoint < lowPt) {
      break
    }
    currentCursor = Orders.findLeftFromCursor(
      pool.orders,
      currentCursor,
      searchStart,
    )
    const nextPt = Math.max(
      lowPt,
      Orders.nearestLeftOneOrBoundary(
        pool.orders,
        currentCursor,
        searchStart,
        pointDelta,
      ),
    )
    if (JSBI.equal(st.liquidity, Consts.ZERO)) {
      st.currentPoint = nextPt
      st.sqrtPrice_96 = LogPowMath.getSqrtPrice(st.currentPoint)
      currentCursor = Orders.findLeftFromCursor(
        pool.orders,
        currentCursor,
        st.currentPoint,
      )
    } else {
      const amountNoFee = MulDivMath.mulDivFloor(
        amount,
        feeRemain,
        Consts.ONE_M,
      )
      if (JSBI.greaterThan(amountNoFee, Consts.ZERO)) {
        const retState = SwapMathX2Y.x2YRange(
          st,
          nextPt,
          sqrtRate_96,
          amountNoFee,
        )
        finished = retState.finished
        let feeAmount = Consts.ZERO
        if (JSBI.greaterThanOrEqual(retState.costX, amountNoFee)) {
          feeAmount = JSBI.subtract(amount, retState.costX)
        } else {
          feeAmount = MulDivMath.mulDivCeil(retState.costX, fee, feeRemain)
        }
        amountY = JSBI.add(amountY, retState.acquireY)
        const cost = JSBI.add(retState.costX, feeAmount)
        amountX = JSBI.add(amountX, cost)
        amount = JSBI.subtract(amount, cost)
        st.currentPoint = retState.finalPt
        st.sqrtPrice_96 = retState.sqrtFinalPrice_96
        st.liquidityX = retState.liquidityX
      } else {
        finished = true
      }
      currentCursor = Orders.findLeftFromCursor(
        pool.orders,
        currentCursor,
        st.currentPoint,
      )
      st.liquidity = pool.orders.liquidity[currentCursor.liquidityIdx]
    }
    if (st.currentPoint <= lowPt) {
      break
    }
  }
  state.point = st.currentPoint
  state.reserve0 = BigInt(st.liquidityX.toString())
  state.sqrtPriceX96 = BigInt(st.sqrtPrice_96.toString())
  state.liquidity = BigInt(st.liquidity.toString())
  return state
}
