import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, PORT, ROUTER_CONFIG, redis } from './config'

import swapRequestStatistics from './SwapRequestStatistics.js'
import { contracts } from './handlers/contracts'
import { liquidityProviders } from './handlers/liquidityProviders'
import { prices } from './handlers/price/index.js'
import { swapController } from './handlers/swap'
import { token } from './handlers/token'
import { extractorClient, priceProvider } from './services'

export async function start() {
  swapRequestStatistics.start()

  await extractorClient.start()

  if (
    ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
    ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
  )
    priceProvider.updatePriceForAllBase()

  return createElysiaCore({
    port: PORT,
    logger,
    isHealthy: () => {
      return extractorClient.ready && redis.status === 'ready'
    },
    prefix: '/route',
  })
    .use(liquidityProviders)
    .use(token)
    .use(contracts)
    .use(prices)
    .use(swapController)
}
