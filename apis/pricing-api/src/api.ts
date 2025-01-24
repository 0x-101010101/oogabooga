import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, PORT, ROUTER_CONFIG } from './config.js'
import { prices } from './handlers/price/index.js'
import { historicalPriceprovider, priceProvider } from './services.js'

export async function start() {
  if (
    ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
    ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
  ) {
    console.log('price ppp')
    priceProvider.updatePriceForAllBase()
  }
  await historicalPriceprovider.start()
  // historicalPriceprovider.priceProvider.updatePriceForAllBase()

  return createElysiaCore({
    port: PORT,
    logger,
    isHealthy: () => historicalPriceprovider.ready,
    prefix: '/route',
  }).use(prices)
}
