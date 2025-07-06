import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'

logger.init('token-list', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

import { tokens } from './handlers/tokens'

const app = createElysiaCore({
  logger,
  prefix: '/token-list',
})
  .use(tokens)
  .listen(PORT)

logger.info(`Token list API started on port ${PORT}`)

export type App = typeof app
