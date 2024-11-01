import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  PORT,
  ROUTER_CONFIG,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'
logger.init('router-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import swapRequestStatistics from './SwapRequestStatistics.js'
import { contracts } from './handlers/contracts'
import { liquidityProviders } from './handlers/liquidityProviders'
import { prices } from './handlers/price/index.js'
import { swapController } from './handlers/swap'
import { token } from './handlers/token'
import { priceProvider, routerProvider } from './services'

// Consider removing later if not useful
// const cpuUsageStatistics = new CPUUsageStatistics(60_000)
// cpuUsageStatistics.start()

if (
  ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] !== true ||
  ROUTER_CONFIG[CHAIN_ID]?.['checkPricesIncrementalModeCorrectness'] === true
)
  priceProvider.updatePriceForAllBase()

routerProvider.start()
swapRequestStatistics.start()

export const app = createElysiaCore({
  port: PORT,
  logger,
  isHealthy: () => routerProvider.ready,
  prefix: '/route',
})
  .use(liquidityProviders)
  .use(token)
  .use(contracts)
  .use(prices)
  .use(swapController)
