import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import swapRequestStatistics from './SwapRequestStatistics.js'
import {} from './config'
import { contracts } from './handlers/contracts'
import { liquidityProviders } from './handlers/liquidityProviders'
import { prices } from './handlers/price/index.js'
import { swapController } from './handlers/swap'
import { token } from './handlers/token'
import { extractorClient, priceProvider } from './services'

export async function start() {
  swapRequestStatistics.start()

  extractorClient.start()
  priceProvider.updatePriceForAllBase()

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
