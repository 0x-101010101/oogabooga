import { EventEmitter } from 'node:events'
import type { CLTick } from '@oogabooga/graph/tines'
import type { LimitOrder } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'

import { logger } from '@oogabooga/core/logger'
import type { Counter } from '../Counter.js'
import type { MultiCallAggregator } from '../MulticallAggregator.js'
import { getLimitOrders, getLiquidities } from './IzumiLiquidityFunctions.js'

interface WordState {
  blockNumber: number
  ordersX: LimitOrder[]
  ordersY: LimitOrder[]
  points: CLTick[] // points
}

type State = {
  point: number
  blockNumber: number
  liquidity: bigint
}

const NUMBER_OF_SURROUNDING_TICKS = 20000
const BATCH_SIZE = 20000

export class WordLoadManager extends EventEmitter {
  poolAddress: Address
  poolSpacing: number
  //pointHelperContract: Address
  client: MultiCallAggregator
  busyCounter?: Counter

  words: Map<number, WordState> = new Map()

  ordersX: Map<number, LimitOrder> = new Map()
  ordersY: Map<number, LimitOrder> = new Map()
  ticks: Map<number, CLTick> = new Map()

  downloadQueue: {
    leftPoint: number
    rightPoint: number
    state: State
  }[] = []
  downloadCycleIsStarted = false
  latestBlockNumber = 0
  blocknumber: number | undefined

  constructor(
    poolAddress: Address,
    poolSpacing: number,
    //pointHelperContract: Address,
    client: MultiCallAggregator,
    counter?: Counter,
  ) {
    super()
    this.poolAddress = poolAddress
    this.poolSpacing = poolSpacing
    //this.pointHelperContract = pointHelperContract
    this.client = client
    this.busyCounter = counter
  }

  wordIndex(point: number) {
    return Math.floor(point / this.poolSpacing / 256)
  }

  async startDownloadCycle() {
    const initialQueueLength = this.downloadQueue.length
    if (initialQueueLength > 0 && this.busyCounter) this.busyCounter.inc()

    try {
      while (this.downloadQueue.length > 0 && this.poolAddress !== undefined) {
        // Take first element
        const queuePoint = this.downloadQueue.shift()

        if (queuePoint === undefined) {
          // Impossible case usually because it checks above
          continue
        }

        const { leftPoint, rightPoint, state } = queuePoint

        // TODO: verify if this is needed to check
        // Ignore if request from old block
        // if (state.blockNumber <= this.latestBlockNumber) {
        //   continue
        // }

        // TODO: consider DLiquidities different from liquidities
        const liquidityData = await getLiquidities(
          this.client,
          this.poolAddress,
          leftPoint,
          rightPoint,
          state.point,
          this.poolSpacing,
          state.liquidity,
          BATCH_SIZE,
        )
        const orderData = await getLimitOrders(
          this.client,
          this.poolAddress,
          leftPoint,
          rightPoint,
          this.poolSpacing,
          BATCH_SIZE,
        )

        liquidityData.point.forEach((point, i) => {
          const tick: CLTick = {
            index: point,
            DLiquidity: liquidityData.liquidities[i],
          }
          this.ticks.set(point, tick)
        })
        orderData.sellingXPoint.forEach((order, i) => {
          const orderX: LimitOrder = {
            index: order,
            sellingToken: orderData.sellingX[i],
          }
          this.ordersX.set(order, orderX)
        })
        orderData.sellingYPoint.forEach((order, i) => {
          const orderY: LimitOrder = {
            index: order,
            sellingToken: orderData.sellingY[i],
          }
          this.ordersY.set(order, orderY)
        })

        this.latestBlockNumber = Math.max(
          this.latestBlockNumber,
          state.blockNumber,
        )
      }
    } catch (_e) {
      logger.error('Error: ', _e)
      logger.extractorWarning(
        `Pool ${this.poolAddress} points downloading failed`,
      )
    }
    if (initialQueueLength > 0 && this.busyCounter) this.busyCounter.dec()
    this.emit('isUpdated')
    this.downloadCycleIsStarted = false
  }

  // TODO: consider adding updateAll again
  onPoolTickChange(point: number, state: State, _updateAll: boolean) {
    //Get Liquidities and limitOrders
    // TODO: revisit the range of these points
    const leftPoint = point - NUMBER_OF_SURROUNDING_TICKS
    const rightPoint = point + NUMBER_OF_SURROUNDING_TICKS
    this.downloadQueue.push({ leftPoint, rightPoint, state })

    this.startDownloadCycle()
  }

  getAllTicks(): CLTick[] {
    return [...this.ticks.values()].sort((a, b) => a.index - b.index)
  }

  getAllLimitOrders(): [LimitOrder[], LimitOrder[]] {
    return [
      [...this.ordersX.values()].sort((a, b) => a.index - b.index),
      [...this.ordersY.values()].sort((a, b) => a.index - b.index),
    ]
  }

  hasSomeTicksAround(point: number): boolean {
    return this.words.has(this.wordIndex(point))
  }

  addLimitOrder(
    eventBlockNumber: bigint,
    point: number,
    sellingAmountDelta: bigint,
    sellXEarnY: boolean,
  ) {
    if (this.latestBlockNumber >= eventBlockNumber) return

    if (sellXEarnY) {
      const orderX = this.ordersX.get(point)

      if (!orderX) {
        this.ordersX.set(point, {
          index: point,
          sellingToken: sellingAmountDelta,
        })
        return
      }

      const newSellingAmount = orderX.sellingToken + sellingAmountDelta
      if (newSellingAmount <= 0n) {
        this.ordersX.delete(point)
        return
      }

      this.ordersX.set(point, { index: point, sellingToken: newSellingAmount })
    } else {
      const orderY = this.ordersY.get(point)

      if (!orderY) {
        this.ordersY.set(point, {
          index: point,
          sellingToken: sellingAmountDelta,
        })
        return
      }

      const newSellingToken = orderY.sellingToken + sellingAmountDelta
      if (newSellingToken <= 0n) {
        this.ordersY.delete(point)
        return
      }

      this.ordersY.set(point, { index: point, sellingToken: newSellingToken })
    }
  }

  addTick(eventBlockNumber: bigint, point: number, amount: bigint) {
    if (this.latestBlockNumber >= eventBlockNumber) return
    const tick = this.ticks.get(point)

    if (!tick) {
      this.ticks.set(point, { index: point, DLiquidity: amount })
      return
    }

    const newLiquidity = tick.DLiquidity + amount
    if (newLiquidity === 0n) {
      this.ticks.delete(point)
    }

    this.ticks.set(point, { index: point, DLiquidity: newLiquidity })
  }
}
