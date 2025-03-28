import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
import { twap } from './handlers/twap.js'

logger.init('gas-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  logger,
  prefix: '/twap',
})
  .use(twap)
  .listen(PORT)

logger.info(`TWAP API started on port ${PORT}`)

export type App = typeof app
