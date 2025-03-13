import { parentPort } from 'node:worker_threads'
import { logger } from '@oogabooga/core/logger'
import {
  type ChainId,
  type PoolCode,
  Router,
  deserializePoolsBinary,
} from '@oogabooga/graph'
import {} from '@oogabooga/graph/config'
import { type RPool, formatToken } from '@oogabooga/graph/tines'
import type {
  OBRouteResult,
  WorkerPayload,
} from '@oogabooga/router/src/worker/types'
import * as _ from 'radash'

// throws if logger isn't initialised here
logger.init('worker-thread-logger', 'N/A', '', '')

if (!parentPort) {
  throw new Error('Bun Workers are not available')
}

parentPort.on('message', (event: WorkerPayload) => {
  const data = event.payload
  const poolIdsSet = new Set(data.poolIds)
  const poolCodesMap = new Map<string, PoolCode<RPool>>()

  const { pools } = deserializePoolsBinary(data.poolCodesBuffer)

  for (const pool of pools) {
    if (poolIdsSet.has(pool.pool.uniqueID())) {
      poolCodesMap.set(pool.pool.uniqueID(), pool)
    }
  }
  const [error, bestRoute] = _.try(() =>
    Router.findBestRouteOB(
      poolCodesMap,
      data.chainId as ChainId,
      formatToken(data.tokenIn),
      data.amountIn,
      formatToken(data.tokenOut),
      data.gasPrice,
      data.liquidityProviders,
      data?.obFlow,
    ),
  )()

  if (error) {
    logger.error(`Worker error: , ${error.message}`)
    parentPort!.postMessage({
      result: null,
      error: error.message,
      resultId: event.id,
    })
    return
  }
  const result: OBRouteResult = {
    ...bestRoute,
    route: {
      ...bestRoute.route,
      legs: JSON.stringify(bestRoute.route.legs),
    },
  }
  parentPort!.postMessage({
    result,
    error: null,
    resultId: event.id,
  })
})
