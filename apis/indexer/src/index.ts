import { logger } from '@oogabooga/utils'
import * as Sentry from '@sentry/bun'
import { CronJob } from 'cron'
import api from './api'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { syncStats } from './service/stats.ts'

logger.init(
  `Indexer-${CHAIN_ID}`,
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

const CronJobWithCheckIn = Sentry.cron.instrumentCron(CronJob, 'sync-stats')

const job = new CronJobWithCheckIn('0 */4 * * *', async () => {
  logger.info('Sync started')
  await syncStats()
  logger.info('Sync finished')
})

job.start()

logger.info(`Server started on port ${PORT}`)

export default {
  port: PORT,
  fetch: api.fetch,
}
