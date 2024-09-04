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
import { initServer } from './api'
import { runSync } from './service/stats'

export const app = initServer({ port: PORT, logger })

const CronJobWithCheckIn = Sentry.cron.instrumentCron(CronJob, 'sync-stats')

const job = new CronJobWithCheckIn('0 */4 * * *', async () =>
  runSync(defaultSyncConfig),
)

job.start()

export let initialSyncFinished = false

runSync(defaultSyncConfig).then(() => {
  initialSyncFinished = true
})
