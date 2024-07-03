import { iZiSwapPool } from 'iziswap-sdk/src/swapQuery/iZiSwapPool'
import { LogPowMath } from 'iziswap-sdk/src/swapQuery/library/LogPowMath'
import { MulDivMath } from 'iziswap-sdk/src/swapQuery/library/MulDivMath'
import { Orders } from 'iziswap-sdk/src/swapQuery/library/Orders'
import type { SwapQuery } from 'iziswap-sdk/src/swapQuery/library/State'
import { SwapMathY2X } from 'iziswap-sdk/src/swapQuery/library/SwapMathY2X'
import { Consts } from 'iziswap-sdk/src/swapQuery/library/consts'
import JSBI from 'jsbi'
import type { CLTick, LimitOrder } from 'sushi/tines'
import type { IzumiPoolSelfState } from './IzumiWatcher'
import type { WordLoadManager } from './IzumiWordLoadManager'

export function swapY2X(
  _state: IzumiPoolSelfState,
  WordManager: WordLoadManager,
  blockNumber: JSBI,
  amount: JSBI,
  highPt: number,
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

  highPt = Math.min(highPt, pool.rightMostPt)

  let amountX = Consts.ZERO
  let amountY = Consts.ZERO
  const st = pool.state

  let finished = false
  const sqrtRate_96 = pool.sqrtRate_96
  const pointDelta = pool.pointDelta
  let currentCursor = Orders.findRightCursor(pool.orders, st.currentPoint)
  const fee = JSBI.BigInt(pool.fee)
  const feeRemain = JSBI.BigInt(1e6 - pool.fee)

  while (st.currentPoint < highPt && !finished) {
    if (currentCursor.isLimitOrderPoint) {
      const amountNoFee = MulDivMath.mulDivFloor(
        amount,
        feeRemain,
        Consts.ONE_M,
      )
      if (JSBI.greaterThan(amountNoFee, Consts.ZERO)) {
        const currX = pool.orders.sellingX[currentCursor.sellingIdx]
        const { costY, acquireX } = SwapMathY2X.y2XAtPrice(
          amountNoFee,
          st.sqrtPrice_96,
          currX,
        )
        if (
          JSBI.lessThan(acquireX, currX) ||
          JSBI.greaterThanOrEqual(costY, amountNoFee)
        ) {
          finished = true
        }
        let feeAmount = Consts.ZERO
        if (JSBI.greaterThanOrEqual(costY, amountNoFee)) {
          feeAmount = JSBI.subtract(amount, costY)
        } else {
          feeAmount = MulDivMath.mulDivCeil(costY, fee, feeRemain)
        }
        const cost = JSBI.add(costY, feeAmount)
        amount = JSBI.subtract(amount, cost)
        amountY = JSBI.add(amountY, cost)
        amountX = JSBI.add(amountX, acquireX)
        WordManager.addLimitOrder(
          BigInt(blockNumber.toString()),
          st.currentPoint,
          -BigInt(acquireX.toString()),
          true,
        )
      } else {
        finished = true
      }
    }
    if (finished) {
      break
    }
    const nextPoint = Math.min(
      Orders.nearestRightOneOrBoundary(
        pool.orders,
        currentCursor,
        st.currentPoint,
        pointDelta,
      ),
      highPt,
    )
    if (JSBI.equal(st.liquidity, Consts.ZERO)) {
      st.currentPoint = nextPoint
      st.sqrtPrice_96 = LogPowMath.getSqrtPrice(st.currentPoint)
      currentCursor = Orders.findRightFromCursor(
        pool.orders,
        currentCursor,
        st.currentPoint,
      )
      st.liquidity = pool.orders.liquidity[currentCursor.liquidityIdx]
      st.liquidityX = st.liquidity
    } else {
      const amountNoFee = MulDivMath.mulDivFloor(
        amount,
        feeRemain,
        Consts.ONE_M,
      )
      if (JSBI.greaterThan(amountNoFee, Consts.ZERO)) {
        const retState = SwapMathY2X.y2XRange(
          st,
          nextPoint,
          sqrtRate_96,
          amountNoFee,
        )

        finished = retState.finished

        let feeAmount = Consts.ZERO
        if (JSBI.greaterThanOrEqual(retState.costY, amountNoFee)) {
          feeAmount = JSBI.subtract(amount, retState.costY)
        } else {
          feeAmount = MulDivMath.mulDivCeil(retState.costY, fee, feeRemain)
        }

        const cost = JSBI.add(retState.costY, feeAmount)
        amountX = JSBI.add(amountX, retState.acquireX)
        amountY = JSBI.add(amountY, cost)

        amount = JSBI.subtract(amount, cost)

        st.currentPoint = retState.finalPt
        st.sqrtPrice_96 = retState.sqrtFinalPrice_96
        st.liquidityX = retState.liquidityX
      } else {
        finished = true
      }
      if (st.currentPoint === nextPoint) {
        currentCursor = Orders.findRightFromCursor(
          pool.orders,
          currentCursor,
          st.currentPoint,
        )
        st.liquidity = pool.orders.liquidity[currentCursor.liquidityIdx]
        st.liquidityX = st.liquidity
      } else {
        // not necessary, because retState.finished must be true
        finished = true
      }
    }
  }

  state.point = st.currentPoint
  state.reserve0 = BigInt(st.liquidityX.toString())
  state.sqrtPriceX96 = BigInt(st.sqrtPrice_96.toString())
  state.liquidity = BigInt(st.liquidity.toString())
  return state
}
