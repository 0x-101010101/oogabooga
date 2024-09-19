import { createElysiaCore, logger } from '@oogabooga/utils'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init('token-list', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

import { tokens } from './handlers/tokens'

const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '/token-list',
}).use(tokens)

export type App = typeof app
