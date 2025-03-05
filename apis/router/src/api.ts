import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  ROUTER_CONFIG,
} from './config'

import { loopInterval } from '@oogabooga/core'
import { deserializePoolsBinary } from '@oogabooga/graph'
import { BroadcastListener } from './BroadcastListener.js'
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
    new BroadcastListener({
      topic: CHAIN_ID.toString(),
      url: BROADCAST_URL,
      eventListener: (buffer) => {
        const { blockNumber, pools, gasPrice } = deserializePoolsBinary(
          Buffer.from(buffer),
        )

        extractorClient.updateState({
          blockNumber,
          pools,
          gasPrice,
        })
      },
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
