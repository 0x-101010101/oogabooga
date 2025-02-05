import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT } from './config/config.js'
import { prices } from './handlers/price/index.js'
import {
  extractorClient,
  priceProvider,
  priceStatistics,
} from './services/services.js'

export async function start() {
  // Order here matters
  await extractorClient.start()
  priceProvider.updatePriceForAllBase()
  priceStatistics.start()

  return createElysiaCore({
    port: PORT,
    logger,
    isHealthy: () => extractorClient.ready,
    prefix: '',
  }).use(prices)
}
