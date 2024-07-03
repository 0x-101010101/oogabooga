import { logger } from '@oogabooga/utils'
import * as Sentry from '@sentry/bun'
import { CronJob } from 'cron'
import api from './api'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { syncStats } from './service/stats.ts'

Sentry.init({
  dsn: SENTRY_DSN,
  environment: SENTRY_ENVIRONMENT,
  serverName: 'Indexer',
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    Sentry.captureConsoleIntegration({
      levels: ['error', 'warn'],
    }),
  ],
  tracesSampleRate: 0.1,
})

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
