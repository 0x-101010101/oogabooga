import { initWorker } from '@oogabooga/router'
import { CHAIN_ID, SENTRY_DSN, SENTRY_ENVIRONMENT } from '../config'

initWorker({
  serviceName: 'router-api',
  chainId: CHAIN_ID.toString(),
  sentryDsn: SENTRY_DSN,
  sentryEnvironment: SENTRY_ENVIRONMENT,
})
