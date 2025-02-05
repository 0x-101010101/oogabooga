import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { logger } from '@oogabooga/core/logger'
import { start } from './api.js'
import {
  CHAIN_ID,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config/config.js'

logger.init('pricing-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

createDummyAPIIfInPREnv(PORT, '/historical-pricing', start)
