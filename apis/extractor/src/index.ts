import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { logger } from '@oogabooga/core/logger'
import { initApi } from './api'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

logger.init('extractor', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const app = await createDummyAPIIfInPREnv('', initApi)
logger.info(`Extractor API started on port ${PORT}`)

app.listen(PORT)

export type ExtractorAPI = typeof app

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
