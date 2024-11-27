import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

import { index } from './api'

logger.init('Indexer', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '/indexer',
}).use(index)

export type App = typeof app
