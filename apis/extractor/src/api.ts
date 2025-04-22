import { reliableFetch } from '@oogabooga/core'
import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { serializePoolsBinary } from '@oogabooga/graph'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  tokenListApi,
} from './config.js'
import extractor from './extractor.js'
import { integrations } from './handlers/integrations/index.js'
import { poolCodesbetweenBinary } from './handlers/pool-codes-between-bin/index.js'
import { poolCodesBetween } from './handlers/pool-codes-between/index.js'
import { poolCodesBin } from './handlers/pool-codes-bin/index.js'
import { poolCodesForToken } from './handlers/pool-codes-for-token/index.js'
import { poolsCodes } from './handlers/pool-codes/index.js'
import { requestedPairs } from './handlers/requested-pairs/index.js'
import { token } from './handlers/token/index.js'
import { getTokens } from './tokens.js'

export const initApi = async () => {
  const [err, tokens] = await getTokens(tokenListApi, CHAIN_ID)
  // Explicit fail, if start fails
  if (err) {
    logger.error('Failed to fetch tokens', err)
    return process.exit(1)
  }

  // Explicit fail, if start fails
  extractor.start(tokens).catch((err) => {
    logger.error('Failed to start extractor', err)
    return process.exit(1)
  })

  if (ENABLE_POOL_WATCHING) {
    logger.info('Pool watching enabled')
    extractor.blockEmitter.on('new-block', (blockNumber) => {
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
          body: poolsBlob,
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
    isHealthy: () => extractor.isStarted(),
    prefix: '',
  })
    .use(poolsCodes)
    .use(poolCodesBetween)
    .use(poolCodesbetweenBinary)
    .use(poolCodesBin)
    .use(poolCodesForToken)
    .use(requestedPairs)
    .use(token)
    .use(integrations)
}
