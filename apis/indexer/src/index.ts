import { logger } from '@oogabooga/utils'
import {
  CHAIN_ID,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  defaultSyncConfig,
} from './config.js'
logger.init('Indexer', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import * as Sentry from '@sentry/bun'
import { CronJob } from 'cron'
import api from './api'
import { runSync } from './service/stats.ts'

logger.info(`Server started on port ${PORT}`)

const CronJobWithCheckIn = Sentry.cron.instrumentCron(CronJob, 'sync-stats')

const job = new CronJobWithCheckIn('0 */4 * * *', async () =>
  runSync(defaultSyncConfig),
)

job.start()

await runSync(defaultSyncConfig)

export default {
  port: PORT,
  fetch: api.fetch,
}
