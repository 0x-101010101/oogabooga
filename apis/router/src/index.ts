import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { logger } from '@oogabooga/core/logger'
import type { Serve } from 'bun'
import { start } from './api.js'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

logger.init('router-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const app = await createDummyAPIIfInPREnv('/route', start)

export default {
  fetch: app.fetch,
  port: PORT,
} satisfies Serve
