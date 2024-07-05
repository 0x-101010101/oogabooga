import { logger } from '@oogabooga/utils'
import * as Sentry from '@sentry/bun'
import { CronJob } from 'cron'
import api from './api'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { runSync } from './service/stats.ts'

logger.init(
  `Indexer-${CHAIN_ID}`,
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const CronJobWithCheckIn = Sentry.cron.instrumentCron(CronJob, 'sync-stats')

const job = new CronJobWithCheckIn('0 */4 * * *', runSync)

job.start()

runSync().catch((e) => {
  logger.error('Error encountered while synchronizing stats on startup', e)
})

logger.info(`Server started on port ${PORT}`)

export default {
  port: PORT,
  fetch: api.fetch,
}
