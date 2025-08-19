import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import { formatToken } from '@oogabooga/graph/currency'
import {
  deserializePoolsBinary,
  NativeWrapProvider,
  type PoolCode,
  Router,
} from '@oogabooga/graph/router'
import type { RPool } from '@oogabooga/graph/tines'
import type {
  OBRouteResult,
  WorkerTaskParams,
} from '@oogabooga/router/src/worker/types'
import { workerPool } from './worker-pool'

export const workerSwap = (data: WorkerTaskParams) => {
  const { pools } = deserializePoolsBinary(data.deserializedPools)

  const poolsWithNativeProvider = pools.concat(
    new NativeWrapProvider(data.tokenIn.chainId).getCurrentPoolList(),
  )

  const poolCodesMap = new Map<string, PoolCode<RPool>>(
    poolsWithNativeProvider.map((pool) => [pool.pool.uniqueID(), pool]),
  )

  try {
    const bestRoute = Router.findBestRouteOB(
      poolCodesMap,
      data.chainId as ChainId,
      formatToken(data.tokenIn),
      data.amountIn,
      formatToken(data.tokenOut),
      data.gasPrice,
      data.routerConfig,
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
    return result
  } catch (error) {
    logger.error('Error in worker:', error)
    throw error
  }
}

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

  workerPool.worker({
    swap: workerSwap,
  })
}
