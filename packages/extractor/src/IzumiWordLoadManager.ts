import {BaseChain, ChainId, initialChainTable} from 'iziswap-sdk/lib/base/types'
import Web3 from 'web3';
import { getLiquidities, getLimitOrders, getPointDelta, getPoolContract, getPoolState } from 'iziswap-sdk/lib/pool/funcs.js';
import { getPoolAddress, getLiquidityManagerContract } from 'iziswap-sdk/lib/liquidityManager/view';
import { Orders } from 'iziswap-sdk/lib/swapQuery/library/Orders'
import { LogPowMath } from 'iziswap-sdk/lib/swapQuery/library/LogPowMath'
import { iZiSwapPool } from 'iziswap-sdk/lib/swapQuery/iZiSwapPool'
import { decimal2Amount, fetchToken } from 'iziswap-sdk/lib/base/token/token';
import { SwapQuery } from 'iziswap-sdk/lib/swapQuery/library/State';
import { SwapX2YModule } from 'iziswap-sdk/lib/swapQuery/swapX2YModule'
import JSBI from 'jsbi';
import { EventEmitter } from 'node:events'
import { Address } from 'abitype'
//import { pointLensAbi } from 'sushi/abi'
import { NUMBER_OF_SURROUNDING_TICKS } from 'sushi/router'
import { CLTick, LimitOrderStruct } from 'sushi/tines'
import { LimitOrder } from 'sushi/tines'
import { Counter } from './Counter.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { warnLog } from './WarnLog.js'

interface WordState {
  blockNumber: number
  ordersX: LimitOrder[] 
  ordersY: LimitOrder[] 
  points: CLTick[] // ticks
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
  //tickHelperContract: Address
  client: MultiCallAggregator
  busyCounter?: Counter

  words: Map<number, WordState> = new Map()
  downloadQueue: number[] = []
  downloadCycleIsStared = false
  latestEventBlockNumber = 0

  constructor(
    poolAddress: Address,
    poolSpacing: number,
    //tickHelperContract: Address,
    client: MultiCallAggregator,
    counter?: Counter,
  ) {
    super()
    this.poolAddress = poolAddress
    this.poolSpacing = poolSpacing
    //this.tickHelperContract = tickHelperContract
    this.client = client
    this.busyCounter = counter
  }

  wordIndex(tick: number) {
    return Math.floor(tick / this.poolSpacing / 256)
  }

  async startDownloadCycle() {
    if (!this.downloadCycleIsStared) {
      this.downloadCycleIsStared = true
      const initialQueueLength = this.downloadQueue.length
      if (initialQueueLength > 0 && this.busyCounter) this.busyCounter.inc()
      const web3: Web3 = new Web3(new Web3.providers.HttpProvider('https://artio.rpc.berachain.com/')) 
            const poolContract =getPoolContract(this.poolAddress, web3) 
         
        
         
            try {
        while (this.downloadQueue.length > 0 && this.poolAddress !== undefined) {
          const wordIndex = this.downloadQueue[this.downloadQueue.length - 1]

          // online query draf
          let state
          let pointDelta
          let orderData: { sellingXPoint: any; sellingX: any; sellingYPoint: any; sellingY: any; }
          let liquidityData: { point: any; liquidities: any; }
          state = await getPoolState(poolContract)
        
          pointDelta = await getPointDelta(poolContract)

          const boundaryLeft = -799999;
          const boundaryRight = 799999;
          let leftPoint: number;
          let rightPoint: number;
          const batchsize = 2000
          const blockNumber = await web3.eth.getBlockNumber()
          

            // Process the pool only if it's within the desired range
                
    
            if (state.currentPoint > boundaryLeft && state.currentPoint < boundaryRight) {
                leftPoint = state.currentPoint - 5000;
                rightPoint = state.currentPoint + 5000;
                liquidityData = await getLiquidities(poolContract, leftPoint, rightPoint!, state.currentPoint, pointDelta, state.liquidity, batchsize);
                orderData = await getLimitOrders(poolContract, leftPoint!, rightPoint!, pointDelta, batchsize);
            } else if (state.currentPoint <= boundaryLeft) {
                leftPoint = boundaryLeft;
                rightPoint = Math.min(state.currentPoint + 5000, boundaryRight);
                liquidityData = await getLiquidities(poolContract, leftPoint, rightPoint!, state.currentPoint, pointDelta, state.liquidity, batchsize);
                orderData = await getLimitOrders(poolContract, leftPoint!, rightPoint!, pointDelta, batchsize);
            }
  
           else {
            // Skip processing this pool if it's not within the desired range
            console.log(`Skipping pool ${this.poolAddress} because current point is outside the desired range.`);
            this.downloadQueue.pop(); // Remove the pool from the download queue
            continue; // Move to the next iteration of the loop
        }
            const lPoints: CLTick[] = liquidityData.point.map((p: any, index: string | number) => ({
            index: p, 
            DLiquidity: BigInt(liquidityData.liquidities[index].toString()), // Convert JSBI to bigint and access by index
          }));
          const limitOrdersX: LimitOrder[] = orderData.sellingXPoint.map((p: any, index: string | number) => ({
            index: p, 
            sellingToken: BigInt(orderData.sellingX[index].toString()), 
          }));

          const limitOrdersY: LimitOrder[] = orderData.sellingYPoint.map((p: any, index: string | number) => ({
            index: p, 
            sellingToken: BigInt(orderData.sellingY[index].toString()), 
          }));
      
          const wordIndexNew = this.downloadQueue[this.downloadQueue.length - 1]
          if (wordIndexNew === wordIndex) {
            const wordBefore = this.words.get(wordIndex);
            // Queue still has the same index at the end
            this.words.set(wordIndex, {
              blockNumber,
              ordersX: limitOrdersX,
              ordersY: limitOrdersY,
              points: lPoints.sort((a: CLTick, b: CLTick) => a.index - b.index),
            })
            this.emit('ticksChanged')
            if (blockNumber >= this.latestEventBlockNumber)
              this.downloadQueue.pop()
          }
        }
      }
     
       catch (_e) {
        console.error("Error: ",_e)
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

  onPoolTickChange(tick: number, updateAll: boolean) {
    const currentTickWord = this.wordIndex(tick)
    const minWord = this.wordIndex(tick - NUMBER_OF_SURROUNDING_TICKS)
    const maxWord = this.wordIndex(tick + NUMBER_OF_SURROUNDING_TICKS)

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

  getMaxTickDiapason(tick: number): CLTick[] {
    const currentTickIndex = this.wordIndex(tick)
    if (!this.words.has(currentTickIndex)) return []
    let minIndex
    let maxIndex
    for (minIndex = currentTickIndex; this.words.has(minIndex); --minIndex);
    for (maxIndex = currentTickIndex + 1; this.words.has(maxIndex); ++maxIndex);
    if (maxIndex - minIndex <= 1) return []

    let points: CLTick[] = []
    for (let i = minIndex + 1; i < maxIndex; ++i)
      points = points.concat((this.words.get(i) as WordState).points)

    const lowerUnknownTick =
      (minIndex + 1) * this.poolSpacing * 256 - this.poolSpacing
    console.assert(
      points.length === 0 || lowerUnknownTick < points[0].index,
      'Error 85: unexpected min tick index',
    )
    points.unshift({
      index: lowerUnknownTick,
      DLiquidity: 0n,
    })
    const upperUnknownTick = maxIndex * this.poolSpacing * 256
    console.assert(
      points[points.length - 1].index < upperUnknownTick,
      'Error 91: unexpected max tick index',
    )
    points.push({
      index: upperUnknownTick,
      DLiquidity: 0n,
    })

    return points
  }

  getMaxOrderDiapason(tick: number):  [LimitOrder[], LimitOrder[]] {
    const currentTickIndex = this.wordIndex(tick)
    if (!this.words.has(currentTickIndex)) return [[],[]]
    let minIndex
    let maxIndex
    for (minIndex = currentTickIndex; this.words.has(minIndex); --minIndex);
    for (maxIndex = currentTickIndex + 1; this.words.has(maxIndex); ++maxIndex);
    if (maxIndex - minIndex <= 1) return [[],[]]

    let ordersX: LimitOrder[] = []
    let ordersY: LimitOrder[] = []
    for (let i = minIndex + 1; i < maxIndex; ++i)
      ordersX = ordersX.concat((this.words.get(i) as WordState).ordersX)
    for (let i = minIndex + 1; i < maxIndex; ++i)
      ordersY = ordersY.concat((this.words.get(i) as WordState).ordersY)
    const lowerUnknownTick =
      (minIndex + 1) * this.poolSpacing * 256 - this.poolSpacing
    console.assert(
      ordersX.length === 0 || lowerUnknownTick < ordersX[0].index,
      'Error 86: unexpected min orderX index',
    )
    console.assert(
      ordersY.length === 0 || lowerUnknownTick < ordersY[0].index,
      'Error 87: unexpected min orderY index',
    )
    ordersX.unshift({
      index: lowerUnknownTick,
      sellingToken: 0n,
    })
    ordersY.unshift({
      index: lowerUnknownTick,
      sellingToken: 0n,
    })
    const upperUnknownTick = maxIndex * this.poolSpacing * 256
    console.assert(
      ordersX[ordersX.length - 1].index < upperUnknownTick,
      'Error 92: unexpected max orderX index',
    )
    console.assert(
      ordersY[ordersY.length - 1].index < upperUnknownTick,
      'Error 93: unexpected max orderY index',
    )
    ordersX.push({
      index: upperUnknownTick,
      sellingToken: 0n,
    })
    ordersY.push({
      index: upperUnknownTick,
      sellingToken: 0n,
    })
    return [ordersX, ordersY]
  }

  hasSomeTicksAround(tick: number): boolean {
    return this.words.has(this.wordIndex(tick))
  }

  addTick(eventBlockNumber: bigint, tick: number, amount: bigint) {
    this.latestEventBlockNumber = Math.max(
      this.latestEventBlockNumber,
      Number(eventBlockNumber),
    )

    const tickWord = this.wordIndex(tick)
    const state = this.words.get(tickWord)
    if (state !== undefined) {
      const { blockNumber, points } = state

      if (eventBlockNumber <= blockNumber) return
      if (points.length === 0 || tick < points[0].index) {
        points.unshift({ index: tick, DLiquidity: amount })
        return
      }
      if (tick === points[0].index) {
        points[0].DLiquidity = points[0].DLiquidity + amount
        if (points[0].DLiquidity === 0n) points.splice(0, 1)
        return
      }

      let start = 0
      let end = points.length
      while (end - start > 1) {
        const middle = Math.floor((start + end) / 2)
        const index = points[middle].index
        if (index < tick) start = middle
        else if (index > tick) end = middle
        else {
          points[middle].DLiquidity = points[middle].DLiquidity + amount
          if (points[middle].DLiquidity === 0n) points.splice(middle, 1)
          return
        }
      }
      points.splice(start + 1, 0, { index: tick, DLiquidity: amount })
    }
  }
}
