import { EventEmitter } from 'node:events'
import { Address } from 'abitype'
import { NUMBER_OF_SURROUNDING_TICKS } from 'sushi/router'
import { CLTick } from 'sushi/tines'
import { LimitOrder } from 'sushi/tines'

import { Counter } from './Counter.js'
import { getLimitOrders, getLiquidities } from './IzumiLiquidityFunctions.js'
import { IzumiPoolSelfState } from './IzumiWatcher.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { warnLog } from './WarnLog.js'

interface WordState {
  blockNumber: number
  ordersX: LimitOrder[]
  ordersY: LimitOrder[]
  points: CLTick[] // points
}

// if positiveFirst == true returns 0, 1, -1, 2, -2, 3, -3, ...
// if positiveFirst == false returns 0, -1, 1, -2, 2, -3, 3, ...
function getJump(index: number, positiveFirst: boolean): number {
  let res
  if (index % 2 === 0) res = -index / 2
  else res = (index + 1) / 2
  return positiveFirst ? res : -res
}

export class WordLoadManager extends EventEmitter {
  poolAddress: Address
  poolSpacing: number
  //pointHelperContract: Address
  client: MultiCallAggregator
  busyCounter?: Counter
  state: IzumiPoolSelfState | undefined

  words: Map<number, WordState> = new Map()
  downloadQueue: number[] = []
  downloadCycleIsStared = false
  latestEventBlockNumber = 0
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
    if (!this.downloadCycleIsStared) {
      this.downloadCycleIsStared = true
      const initialQueueLength = this.downloadQueue.length
      if (initialQueueLength > 0 && this.busyCounter) this.busyCounter.inc()

      try {
        while (
          this.downloadQueue.length > 0 &&
          this.poolAddress !== undefined
        ) {
          const wordIndex = this.downloadQueue[this.downloadQueue.length - 1]
          //Get rid, and use state from Watcher
          const state = this.state
          //Use pointdelta from Watcher
          const pointDelta = this.poolSpacing

          let leftPoint: number
          let rightPoint: number
          const batchsize = 2000
          //blocknumber also from there
          const blockNumber = this.blocknumber

          //Get Liquidities and limitOrders
          if (state !== undefined && blockNumber !== undefined) {
            leftPoint = state.point - 1000
            rightPoint = state.point + 1000

            const liquidityData = await getLiquidities(
              this.client,
              this.poolAddress,
              leftPoint!,
              rightPoint!,
              state.point,
              pointDelta,
              state.liquidity.toString(),
              batchsize,
            )
            const orderData = await getLimitOrders(
              this.client,
              this.poolAddress,
              leftPoint!,
              rightPoint!,
              pointDelta,
              batchsize,
            )

            const lPoints: CLTick[] = liquidityData.point.map(
              (p: any, index: number) => ({
                index: p,
                DLiquidity: BigInt(liquidityData.liquidities[index].toString()),
              }),
            )

            const limitOrdersX: LimitOrder[] = orderData.sellingXPoint.map(
              (p: any, index: number) => ({
                index: p,
                sellingToken: BigInt(orderData.sellingX[index].toString()),
              }),
            )

            const limitOrdersY: LimitOrder[] = orderData.sellingYPoint.map(
              (p: any, index: number) => ({
                index: p,
                sellingToken: BigInt(orderData.sellingY[index].toString()),
              }),
            )

            const wordIndexNew =
              this.downloadQueue[this.downloadQueue.length - 1]

            if (wordIndexNew === wordIndex) {
              // Queue still has the same index at the end
              this.words.set(wordIndex, {
                blockNumber,
                ordersX: limitOrdersX.sort((a, b) => a.index - b.index),
                ordersY: limitOrdersY.sort((a, b) => a.index - b.index),
                points: lPoints.sort(
                  (a: CLTick, b: CLTick) => a.index - b.index,
                ),
              })
              this.emit('pointsChanged')
              if (blockNumber >= this.latestEventBlockNumber)
                this.downloadQueue.pop()
            }
          }
        }
      } catch (_e) {
        console.error('Error: ', _e)
        warnLog(
          this.client.chainId,
          `Pool ${this.poolAddress} points downloading failed`,
        )
      }
      if (initialQueueLength > 0 && this.busyCounter) this.busyCounter.dec()
      this.emit('isUpdated')
      this.downloadCycleIsStared = false
    }
  }

  onPoolTickChange(point: number, updateAll: boolean) {
    const currentTickWord = this.wordIndex(point)
    const minWord = this.wordIndex(point - NUMBER_OF_SURROUNDING_TICKS)
    const maxWord = this.wordIndex(point + NUMBER_OF_SURROUNDING_TICKS)

    if (updateAll) {
      // the only case when inactual words are removed
      Array.from(this.words.keys()).forEach((index) => {
        if (index < minWord || index > maxWord) this.words.delete(index)
      })
    }

    const direction = currentTickWord - minWord <= maxWord - currentTickWord
    const wordNumber = maxWord - minWord
    const pendingWord: number | undefined =
      this.downloadQueue[this.downloadQueue.length - 1]
    const queue: number[] = []
    for (let i = wordNumber; i >= 0; --i) {
      const wordIndex = currentTickWord + getJump(i, direction)
      if (wordIndex === pendingWord) continue // will be set at the end
      const wordState = this.words.get(wordIndex)
      if (updateAll || wordState === undefined) queue.push(wordIndex)
    }
    if (pendingWord !== undefined) queue.push(pendingWord)
    this.downloadQueue = queue

    this.startDownloadCycle()
  }

  getMaxTickDiapason(point: number): CLTick[] {
    const pointIndex = this.wordIndex(point)
    console.log('Point itself: ', point)
    console.log('pointIndex: ', pointIndex)
    if (!this.words.has(pointIndex)) return []
    let minIndex
    let maxIndex
    for (minIndex = pointIndex; this.words.has(minIndex); --minIndex);
    for (maxIndex = pointIndex + 1; this.words.has(maxIndex); ++maxIndex);
    if (maxIndex - minIndex <= 1) return []

    let points: CLTick[] = []
    for (let i = minIndex + 1; i < maxIndex; ++i)
      points = points.concat((this.words.get(i) as WordState).points)

    const lowerUnknownPoint =
      (minIndex + 1) * this.poolSpacing * 256 - this.poolSpacing
    console.log('lowerUnknownPoint: ', lowerUnknownPoint)
    console.log('first point index: ', points[0].index)
    console.assert(
      points.length === 0 || lowerUnknownPoint < points[0].index,
      'Error 85: unexpected min point index',
    )
    points.unshift({
      index: lowerUnknownPoint,
      DLiquidity: 0n,
    })
    const upperUnknownPoint = maxIndex * this.poolSpacing * 256
    console.log('upperUnknownPoint: ', upperUnknownPoint)
    console.log('last index: ', points[points.length - 1].index)
    console.assert(
      points[points.length - 1].index < upperUnknownPoint,
      'Error 91: unexpected max point index',
    )
    points.push({
      index: upperUnknownPoint,
      DLiquidity: 0n,
    })

    return points
  }

  getMaxOrderDiapason(point: number): [LimitOrder[], LimitOrder[]] {
    const pointIndex = this.wordIndex(point)
    if (!this.words.has(pointIndex)) return [[], []]
    let minIndex
    let maxIndex
    for (minIndex = pointIndex; this.words.has(minIndex); --minIndex);
    for (maxIndex = pointIndex + 1; this.words.has(maxIndex); ++maxIndex);
    if (maxIndex - minIndex <= 1) return [[], []]

    let ordersX: LimitOrder[] = []
    let ordersY: LimitOrder[] = []
    for (let i = minIndex + 1; i < maxIndex; ++i)
      ordersX = ordersX.concat((this.words.get(i) as WordState).ordersX)
    for (let i = minIndex + 1; i < maxIndex; ++i)
      ordersY = ordersY.concat((this.words.get(i) as WordState).ordersY)
    const lowerUnknownPoint =
      (minIndex + 1) * this.poolSpacing * 256 - this.poolSpacing
    console.assert(
      ordersX.length === 0 || lowerUnknownPoint < ordersX[0].index,
      'Error 86: unexpected min orderX index',
    )
    console.log('OrderY Index: ', ordersY.length)
    console.log('lowerUnknownPoint: ', lowerUnknownPoint)
    console.log('index 0 : ', ordersY[0].index)
    console.assert(
      ordersY.length === 0 || lowerUnknownPoint < ordersY[0].index,
      'Error 87: unexpected min orderY index',
    )
    ordersX.unshift({
      index: lowerUnknownPoint,
      sellingToken: 0n,
    })
    ordersY.unshift({
      index: lowerUnknownPoint,
      sellingToken: 0n,
    })
    const upperUnknownPoint = maxIndex * this.poolSpacing * 256
    console.assert(
      ordersX[ordersX.length - 1].index < upperUnknownPoint,
      'Error 92: unexpected max orderX index',
    )
    console.assert(
      ordersY[ordersY.length - 1].index < upperUnknownPoint,
      'Error 93: unexpected max orderY index',
    )
    ordersX.push({
      index: upperUnknownPoint,
      sellingToken: 0n,
    })
    ordersY.push({
      index: upperUnknownPoint,
      sellingToken: 0n,
    })
    return [ordersX, ordersY]
  }

  hasSomeTicksAround(point: number): boolean {
    return this.words.has(this.wordIndex(point))
  }

  addLimitOrder(
    eventBlockNumber: bigint,
    point: number,
    sellingtoken: bigint,
    sellXEarnY: boolean,
  ) {
    this.latestEventBlockNumber = Math.max(
      this.latestEventBlockNumber,
      Number(eventBlockNumber),
    )

    const pointWord = this.wordIndex(point)
    const state = this.words.get(pointWord)
    if (state !== undefined) {
      const { blockNumber, ordersX, ordersY } = state
      if (eventBlockNumber <= blockNumber) return
      if (sellXEarnY) {
        const existingOrderXIndex = ordersX.findIndex(
          (order) => order.index === point,
        )
        if (ordersX.length === 0 || existingOrderXIndex === -1) {
          ordersX.push({ index: point, sellingToken: sellingtoken })
          return
        }
        if (point === ordersX[existingOrderXIndex].index) {
          ordersX[existingOrderXIndex].sellingToken =
            ordersX[existingOrderXIndex].sellingToken + sellingtoken
          if (ordersX[existingOrderXIndex].sellingToken === 0n)
            ordersX.splice(existingOrderXIndex, 1)
          return
        }
      } else {
        const existingOrderYIndex = ordersY.findIndex(
          (order) => order.index === point,
        )
        if (ordersY.length === 0 || existingOrderYIndex === -1) {
          ordersY.push({ index: point, sellingToken: sellingtoken })
          return
        }
        if (point === ordersY[existingOrderYIndex].index) {
          ordersY[existingOrderYIndex].sellingToken =
            ordersY[existingOrderYIndex].sellingToken + sellingtoken
          if (ordersY[existingOrderYIndex].sellingToken === 0n)
            ordersY.splice(existingOrderYIndex, 1)
          return
        }
      }
    }
  }

  resetLimitOrder(
    eventBlockNumber: bigint,
    point: number,
    sellingtoken: bigint,
    sellXEarnY: boolean,
  ): void {
    this.latestEventBlockNumber = Math.max(
      this.latestEventBlockNumber,
      Number(eventBlockNumber),
    )

    const pointWord = this.wordIndex(point)
    let state = this.words.get(pointWord)

    // Ensure state exists or initialize it
    if (state === undefined) {
      state = {
        blockNumber: eventBlockNumber as unknown as number,
        ordersX: [],
        ordersY: [],
        points: [],
      }
      this.words.set(pointWord, state)
    } else if (eventBlockNumber <= state.blockNumber) {
      return // Do not update if the event block number is not greater
    }

    // Select the appropriate orders array based on sellXEarnY
    const targetOrders = sellXEarnY ? state.ordersY : state.ordersX // sellXEarnY is inverted here becuase of the way the function is called (on Swap event)

    // Find and remove the existing order at the specific point, if it exists
    const index = targetOrders.findIndex((order) => order.index === point)
    if (index !== -1) {
      targetOrders.splice(index, 1)
    }

    // Set the new order at the specified point
    targetOrders.push({ index: point, sellingToken: sellingtoken })

    // Update the block number to the event block number
    state.blockNumber = eventBlockNumber as unknown as number
  }

  addTick(eventBlockNumber: bigint, point: number, amount: bigint) {
    this.latestEventBlockNumber = Math.max(
      this.latestEventBlockNumber,
      Number(eventBlockNumber),
    )

    const pointWord = this.wordIndex(point)
    const state = this.words.get(pointWord)
    if (state !== undefined) {
      const { blockNumber, points } = state

      if (eventBlockNumber <= blockNumber) return
      if (points.length === 0 || point < points[0].index) {
        points.unshift({ index: point, DLiquidity: amount })
        return
      }
      if (point === points[0].index) {
        points[0].DLiquidity = points[0].DLiquidity + amount
        if (points[0].DLiquidity === 0n) points.splice(0, 1)
        return
      }

      let start = 0
      let end = points.length
      while (end - start > 1) {
        const middle = Math.floor((start + end) / 2)
        const index = points[middle].index
        if (index < point) start = middle
        else if (index > point) end = middle
        else {
          points[middle].DLiquidity = points[middle].DLiquidity + amount
          if (points[middle].DLiquidity === 0n) points.splice(middle, 1)
          return
        }
      }
      points.splice(start + 1, 0, { index: point, DLiquidity: amount })
    }
  }
  updateState(newState: IzumiPoolSelfState | undefined, blocknumber: number) {
    // Update WordLoadManager's internal state
    this.state = newState
    this.blocknumber = blocknumber
  }
}
