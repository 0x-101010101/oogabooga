// Import instrumentation FIRST, before any other imports
import { createElysiaCore } from '@oogabooga/core/elysia'
import '@oogabooga/core/instrumentation'
import { logger } from '@oogabooga/core/logger'
import {
  OTEL_EXPORTER_OTLP_ENDPOINT,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config.js'
import { tokens } from './handlers/tokens'

logger.init('token-list', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

const app = createElysiaCore({
  logger,
  prefix: '/token-list',
  otel: { enabled: OTEL_EXPORTER_OTLP_ENDPOINT !== undefined },
})
  .use(tokens)
  .listen(PORT)

logger.info(`Token list API started on port ${PORT}`)

export type App = typeof app
