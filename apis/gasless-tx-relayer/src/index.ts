import * as Sentry from '@sentry/bun'

import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from '~/config'
import app from '~/server'

Sentry.init({
  dsn: SENTRY_DSN,
  environment: SENTRY_ENVIRONMENT,
  serverName: 'GaslessTxRelayer',
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    Sentry.captureConsoleIntegration({
      levels: ['error', 'warn'],
    }),
  ],
  tracesSampleRate: 0.1,
})

console.log(`Server started on port ${PORT}`)

export default {
  port: PORT,
  fetch: app.fetch,
}
