import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
import { gas } from './handlers/gas.js'

logger.init('twap-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  logger,
  prefix: '/gas',
})
  .use(gas)
  .listen(PORT)

logger.info(`Gas API started on port ${PORT}`)

export type App = typeof app
