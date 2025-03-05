import { logger } from '@oogabooga/core/logger'
import { Broadcast } from './broadcast'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'

logger.init('Broadcast', 'n/a', SENTRY_DSN, SENTRY_ENVIRONMENT)

new Broadcast(PORT)
