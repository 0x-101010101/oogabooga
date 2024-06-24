import { cors } from '@elysiajs/cors'
import * as Sentry from '@sentry/bun'
import { Elysia } from 'elysia'

import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from '~/config'
import { v1 } from '~/handlers'
import { openTelemetry } from '~/instrumentation'
import { priceProvider, routerProvider } from '~/providers'

Sentry.init({
  serverName: `public-api-${CHAIN_ID}`,
  dsn: SENTRY_DSN,
  environment: SENTRY_ENVIRONMENT,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    Sentry.captureConsoleIntegration({
      levels: ['error', 'warn'],
    }),
  ],
  tracesSampleRate: 0.1,
})

openTelemetry.start()
routerProvider.start()
priceProvider.updatePriceForAllBase()

new Elysia()
  .get('/health', ({ error }) => (routerProvider.ready ? 'ok' : error(503)))
  .use(v1)
  .use(cors())
  .listen(PORT)

console.info(`Server is running on port ${PORT}`)
