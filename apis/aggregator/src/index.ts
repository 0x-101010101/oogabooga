import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { aggregatorsHandler, quoteStreamHandler, swapHandler } from './handlers'
import tokenDecimalsCache from './services/token-decimals-cache'

logger.init('aggregator', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  logger,
  prefix: '/aggregator',
})
  .use(swapHandler)
  .use(aggregatorsHandler)
  .use(quoteStreamHandler)

logger.info(`Aggregator API started on port ${PORT}`)

app.listen(PORT)

tokenDecimalsCache.preloadTokens().catch((error) => {
  logger.error('Failed to preload token decimals', { error })
})

export type AggregatorAPI = typeof app

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
