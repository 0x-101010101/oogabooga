import { logger } from '@oogabooga/utils'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from '~/config'
import app from '~/server'

logger.init(
  'GaslessTxRelayer',
  CHAIN_ID.toString(),
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

logger.info(`Server started on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
