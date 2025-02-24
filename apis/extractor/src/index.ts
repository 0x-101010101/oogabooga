import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { logger } from '@oogabooga/core/logger'
import { initApi } from './api.js'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'

logger.init('extractor', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

const app = await createDummyAPIIfInPREnv('', initApi)

app.listen(PORT)

process.on('SIGTERM', (code) => {
  logger.info(`About to exit with code: ${code}`)
})
