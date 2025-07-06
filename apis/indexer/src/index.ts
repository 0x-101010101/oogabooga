import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { index } from './api'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

logger.init('Indexer', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  logger,
  prefix: '/indexer',
})
  .use(index)
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type App = typeof app
