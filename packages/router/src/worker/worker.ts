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
  WorkerTaskParams,
} from '@oogabooga/router/src/worker/types'
import { workerPool } from './worker-pool'

export async function initWorker({
  serviceName,
  chainId,
  sentryDsn,
  sentryEnvironment,
}: {
  serviceName: string
  chainId: string
  sentryDsn: string
  sentryEnvironment: string
}) {
  logger.init(serviceName, chainId, sentryDsn, sentryEnvironment)

  const swap = (data: WorkerTaskParams) => {
    const poolCodesMap = new Map<string, PoolCode<RPool>>()
    const { pools } = deserializePoolsBinary(data.deserializedPools)

    for (const pool of pools) {
      poolCodesMap.set(pool.pool.uniqueID(), pool)
    }

    const nativeProvider = new NativeWrapProvider(data.tokenIn.chainId)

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
        data.isProd,
        data.enableCompetitorFee,
      )

      const result: OBRouteResult = {
        ...bestRoute,
        route: {
          ...bestRoute.route,
          legs: JSON.stringify(bestRoute.route.legs),
        },
      }
      return result
    } catch (error) {
      logger.error('Error in worker:', error)
      throw error
    }
  }

  workerPool.worker({
    swap,
  })
}
