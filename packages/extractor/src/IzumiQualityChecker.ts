import { Address, Log } from 'viem'
import { IzumiWatcher } from './IzumiWatcher.js'
import { warnLog } from './WarnLog.js'

const delay = async (ms: number) => new Promise((res) => setTimeout(res, ms))

export enum PoolSyncState {
  LiquidityMismatch = 'liquidity mismatch',
  PriceMismatch = 'price mismatch',
  CurrentTickMicmatch = 'point mismatch',
  TicksStartMismatch = 'points start mismatch',
  TicksFinishMismatch = 'points finish mismatch',
  TicksMismatch = 'points mismatch',
  ReservesMismatch = 'reserves mismatch',
  Match = 'data 100% correct',
  CheckFailed = 'check failed',
}

export type QualityCheckerCallBackArg = {
  ethalonPool: IzumiWatcher
  correctPool?: IzumiWatcher
  status: PoolSyncState
}

export type QualityCheckerCallBack = (arg: QualityCheckerCallBackArg) => boolean

export class QualityChecker {
  readonly checkAfterLogsNumber: number
  readonly callBack
  checkingPools: Map<string, IzumiWatcher> = new Map()
  poolsLogCounter: Map<string, number> = new Map()
  totalCheckCounter = 0
  totalMatchCounter = 0

  constructor(checkAfterLogsNumber: number, callBack: QualityCheckerCallBack) {
    this.checkAfterLogsNumber = checkAfterLogsNumber
    this.callBack = callBack
  }

  async check(
    pool: IzumiWatcher,
    newPool: IzumiWatcher,
  ): Promise<[IzumiWatcher | undefined, PoolSyncState, number, number]> {
    try {
      await newPool.updatePoolState()
      for (let i = 0; i < 3600; ++i) {
        await delay(20000)
        if (
          newPool.isStable() &&
          pool.isStable() &&
          pool.state &&
          newPool.state &&
          pool.latestEventBlockNumber === newPool.latestEventBlockNumber
        ) {
          //this.totalCheckCounter++
          if (pool.state.liquidity !== newPool.state.liquidity)
            return [newPool, PoolSyncState.LiquidityMismatch, 1, 0]
          if (pool.state.sqrtPriceX96 !== newPool.state.sqrtPriceX96)
            return [newPool, PoolSyncState.PriceMismatch, 1, 0]
          if (pool.state.point !== newPool.state.point)
            return [newPool, PoolSyncState.CurrentTickMicmatch, 1, 0]
          const points0 = pool.getTicks()
          points0.shift()
          points0.pop()
          const points1 = newPool.getTicks()
          points1.shift()
          points1.pop()
          if (points1.length > 0) {
            const start = points0.findIndex((t) => t.index === points1[0].index)
            if (start === -1)
              return [newPool, PoolSyncState.TicksStartMismatch, 1, 0]
            if (points0.length < start + points1.length)
              [newPool, PoolSyncState.TicksFinishMismatch]
            for (let i = 0; i < points1.length; ++i) {
              if (
                points0[i + start].index !== points1[i].index ||
                points0[i + start].DLiquidity !== points1[i].DLiquidity
              )
                return [newPool, PoolSyncState.TicksMismatch, 1, 0]
            }
          }
          //this.totalMatchCounter++
          if (
            pool.state.reserve0 !== newPool.state.reserve0 ||
            pool.state.reserve1 !== newPool.state.reserve1
          )
            return [newPool, PoolSyncState.ReservesMismatch, 1, 1]
          return [undefined, PoolSyncState.Match, 1, 1]
        }
      }
      warnLog(pool.client.chainId, 'Quality check timeout error')
    } catch (_e) {
      warnLog(pool.client.chainId, 'Quality check error')
    }
    return [undefined, PoolSyncState.CheckFailed, 0, 0]
  }

  processLog(l: Log, pool: IzumiWatcher) {
    const addr = l.address.toLowerCase()
    const checkingPool = this.checkingPools.get(addr)
    if (checkingPool) checkingPool.processLog(l)
    else {
      const counter = this.poolsLogCounter.get(addr) || 0
      if (counter < this.checkAfterLogsNumber)
        this.poolsLogCounter.set(addr, counter + 1)
      else {
        const newPool = new IzumiWatcher(
          pool.provider,
          pool.address,
          // pool.pointHelperContract,
          pool.token0,
          pool.token1,
          pool.fee,
          pool.spacing,
          pool.client,
          pool.busyCounter,
        )
        this.checkingPools.set(addr, newPool)
        this.check(pool, newPool).then((res) => {
          this.totalCheckCounter += res[2]
          this.totalMatchCounter += res[3]
          if (
            !this.callBack({
              ethalonPool: pool,
              correctPool: res[0],
              status: res[1],
            })
          ) {
            // return counters back
            this.totalCheckCounter -= res[2]
            this.totalMatchCounter -= res[3]
          }
          this.poolsLogCounter.set(addr, 0)
          this.checkingPools.delete(addr)
        })
      }
    }
  }
}
