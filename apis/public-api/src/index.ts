import { logger } from '@oogabooga/utils'
import { CHAIN_ID, PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init('public-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'

import { helmet } from 'elysia-helmet'
import { v1 } from '~/handlers'
import { priceProvider, routerProvider } from '~/providers'

await routerProvider.start()
priceProvider.updatePriceForAllBase()

new Elysia()
  .get('/health', ({ error }) => (routerProvider.ready ? 'ok' : error(503)))
  .use(v1)
  .use(
    // Updated this to make sure that docs are being displayed as expected
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'script-src': ["'self'", 'https://cdn.jsdelivr.net/'],
        },
      },
    }),
  )
  .use(cors())
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)
