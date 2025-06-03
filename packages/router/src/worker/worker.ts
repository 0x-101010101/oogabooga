import type { MessagePort } from 'node:worker_threads'
import { logger } from '@oogabooga/core/logger'
import {
  type ChainId,
  NativeWrapProvider,
  type PoolCode,
  Router,
  deserializePoolsBinary,
  formatToken,
} from '@oogabooga/graph'
import type { RPool } from '@oogabooga/graph/tines'
import type {
  OBRouteResult,
  WorkerPayload,
} from '@oogabooga/router/src/worker/types'

export class RouterWorker {
  private readonly parentPort!: MessagePort

  constructor(parentPort: MessagePort | null, enableWorkers: boolean) {
    if (!enableWorkers) return
    if (!parentPort) throw new Error('parent port is undefined')
    this.parentPort = parentPort
    this.parentPort.on('message', this.handleMessage.bind(this))
    this.parentPort.on('error', this.handleError.bind(this))
  }

  private handleError(error: Error): void {
    logger.error(`Worker encountered an error: ${error.message}`)
    this.parentPort!.postMessage({
      result: null,
      error: `Worker error: ${error.message}`,
      resultId: null,
    })
  }

  private handleMessage(event: WorkerPayload) {
    const data = event.payload

    const poolCodesMap = new Map<string, PoolCode<RPool>>()
    const nativeProvider = new NativeWrapProvider(data.tokenIn.chainId)
    const { pools } = deserializePoolsBinary(data.deserializedPools)

    for (const pool of pools) {
      poolCodesMap.set(pool.pool.uniqueID(), pool)
    }

    nativeProvider
      .getCurrentPoolList()
      .forEach((p) => poolCodesMap.set(p.pool.uniqueID(), p))

    try {
      const bestRoute = Router.findBestRouteOB(
        poolCodesMap,
        data.chainId as ChainId,
        formatToken(data.tokenIn),
        data.amountIn,
        formatToken(data.tokenOut),
        data.gasPrice,
        data.liquidityProviders,
        data?.obFlow,
        data.poolBlacklist,
      )

      const result: OBRouteResult = {
        ...bestRoute,
        route: {
          ...bestRoute.route,
          legs: JSON.stringify(bestRoute.route.legs),
        },
      }

      this.parentPort.postMessage({
        result,
        error: null,
        resultId: event.id,
      })
    } catch (error) {
      logger.error(`Worker error:`, error)
      this.parentPort.postMessage({
        result: null,
        error: error instanceof Error ? error.message : String(error),
        resultId: event.id,
      })
    }
  }
}
