import { cors } from '@elysiajs/cors'
import { logger } from '@oogabooga/utils'
import { Elysia } from 'elysia'

import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from '~/config'
import { v1 } from '~/handlers'
import { openTelemetry } from '~/instrumentation'
import { priceProvider, routerProvider } from '~/providers'

logger.init('public-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)
openTelemetry.start()
routerProvider.start()
priceProvider.updatePriceForAllBase()

new Elysia()
  .get('/health', ({ error }) => (routerProvider.ready ? 'ok' : error(503)))
  .use(v1)
  .use(cors())
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)
