import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { createAnalyticsDb, createDb } from '@oogabooga/database'
import {
  ANALYTICS_DATABASE_URL,
  CHAIN_ID,
  DATABASE_URL,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'

logger.init('Indexer', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import { index } from './api'

export const db = createDb(DATABASE_URL)
export const analyticsDb = createAnalyticsDb(ANALYTICS_DATABASE_URL)

export const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '/indexer',
}).use(index)
