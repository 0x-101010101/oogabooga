import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { logger } from '@oogabooga/core/logger'
import { start } from './api.js'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

// Consider removing later if not useful
// const cpuUsageStatistics = new CPUUsageStatistics(60_000)
// cpuUsageStatistics.start()

logger.init('router-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

createDummyAPIIfInPREnv(PORT, '/route', () => start)
