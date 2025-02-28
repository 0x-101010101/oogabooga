import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  ROUTER_CONFIG,
  redisSub,
} from './config'

import { cleanupExit, loopInterval } from '@oogabooga/core'
import { deserializePoolsBinary } from '@oogabooga/graph'
import swapRequestStatistics from './SwapRequestStatistics.js'
import { contracts } from './handlers/contracts'
import { liquidityProviders } from './handlers/liquidityProviders'
import { prices } from './handlers/price/index.js'
import { swapController } from './handlers/swap'
import { token } from './handlers/token'
import { extractorClient, priceProvider } from './services'

export async function start() {
  swapRequestStatistics.start()

  extractorClient.start(ENABLE_POOL_WATCHING)

  if (
    ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
    ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
  )
    priceProvider.updatePriceForAllBase()

  if (ENABLE_POOL_WATCHING) {
    redisSub.subscribe(`pool-codes-${CHAIN_ID}`, (err, count) => {
      if (err) {
        // Just like other commands, subscribe() can fail for some reasons,
        // ex network issues.
        logger.error('Failed to subscribe: %s', err.message)
      } else {
        // `count` represents the number of channels this client are currently subscribed to.
        logger.info(
          `Subscribed successfully! This client is currently subscribed to ${count} channels.`,
        )
      }
    })

    redisSub.on('messageBuffer', (_, message) => {
      const { blockNumber, pools, gasPrice } = deserializePoolsBinary(message)

      extractorClient.updateState({
        blockNumber,
        pools,
        gasPrice,
      })
    })

    redisSub.on('error', (e) => {
      // For now just log the error, decide what to do later
      logger.error('Redis subscription failed', e)
    })

    cleanupExit(() => {
      redisSub.unsubscribe()
      redisSub.disconnect()
      logger.info('Redis client disconnected')
    })

    // Check health of pool watcher
    loopInterval(async () => {
      // If extractor ready and timeout has passed
      if (
        extractorClient.ready &&
        Date.now() - extractorClient.lastUpdatedTimestamp >
          POOL_WATCHER_HEALTH_CHECK_TIMEOUT
      ) {
        logger.warning('Pool watcher out of sync, updating now')
        await extractorClient.updatePools()
      }
    }, POOL_WATCHER_HEALTH_CHECK_INTERVAL)
  } else {
    logger.info('Pool watching is disabled')
  }

  return createElysiaCore({
    logger,
    isHealthy: () => extractorClient.ready,
    prefix: '/route',
  })
    .use(liquidityProviders)
    .use(token)
    .use(contracts)
    .use(prices)
    .use(swapController)
}
