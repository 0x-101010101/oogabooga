import { logger } from '@oogabooga/utils'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init(
  'GaslessTxRelayer',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

import app from '~/server'
logger.info(`Server started on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
