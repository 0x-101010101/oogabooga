import { reliableFetch } from '@oogabooga/core'
import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { serializePoolsBinary } from '@oogabooga/graph/router'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  tokenListApi,
} from './config'
import { extractor } from './extractor'
import { extractorInsights } from './handlers/extractor-insights'
import { integrations } from './handlers/integrations'
import { memoryAnalysis } from './handlers/memory-analysis'
import { poolCodesbetweenBinary } from './handlers/pool-codes-between-bin'
import { poolCodesBin } from './handlers/pool-codes-bin'
import { requestedPairs } from './handlers/requested-pairs'
import { token } from './handlers/token/index'
import { getTokens } from './tokens'

export const initApi = async () => {
  const [err, tokens] = await getTokens(tokenListApi, CHAIN_ID)
  // Explicit fail, if start fails
  if (err) {
    logger.error('Failed to fetch tokens', err)
    return process.exit(1)
  }

  // Explicit fail, if start fails
  extractor.start(tokens).catch((err: Error) => {
    logger.error('Failed to start extractor', err)
    return process.exit(1)
  })

  if (ENABLE_POOL_WATCHING) {
    logger.info('Pool watching enabled')
    extractor.blockEmitter.on('new-block', (blockNumber: number) => {
      // Don't run if not started yet
      if (!extractor.isStarted()) return

      logger.info(`Emitting block pools: ${blockNumber}`)

      const poolCodes = extractor.getCurrentPoolCodes()
      const gasPrice = extractor.gasPriceProvider.getCurrentGasPrice()

      const poolsBlob = serializePoolsBinary(poolCodes, blockNumber, gasPrice, {
        stateId: 1,
        prevStateId: 0,
      })

      reliableFetch(
        new Request(`${BROADCAST_URL}/publish/${CHAIN_ID}`, {
          method: 'POST',
          body: poolsBlob as unknown as ArrayBuffer,
        }),
      ).catch((err) =>
        logger.error(`Failed to publish pool data ${blockNumber}`, err),
      )
    })
  } else {
    logger.info('Pool watching disabled')
  }

  return createElysiaCore({
    logger,
    isHealthy: () => {
      const started = extractor.isStarted()
      logger.info(`health checker is returning ${started}`)
      return started
    },
    prefix: '',
  })
    .use(poolCodesbetweenBinary)
    .use(poolCodesBin)
    .use(requestedPairs)
    .use(token)
    .use(integrations)
    .use(extractorInsights)
    .use(memoryAnalysis)
}
