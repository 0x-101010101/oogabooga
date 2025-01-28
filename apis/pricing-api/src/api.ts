import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT } from './config/config.js'
import { prices } from './handlers/price/index.js'
import { historicalPriceprovider, priceProvider } from './services/services.js'

export async function start() {
  priceProvider.updatePriceForAllBase()
  await historicalPriceprovider.start()

  return createElysiaCore({
    port: PORT,
    logger,
    isHealthy: () => historicalPriceprovider.ready,
    prefix: '/historical-pricing',
  }).use(prices)
}
