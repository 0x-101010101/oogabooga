import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  BARTIO_PROD_DOMAIN,
  CARTIO_PROD_DOMAIN,
  CHAIN_ID,
  IS_PROD,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config.js'

logger.init('public-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

import { ChainId } from 'sushi'
import { v1 } from '~/handlers'
import { priceProvider, routerProvider } from '~/providers'

async function start() {
  await routerProvider.start()
  priceProvider.updatePriceForAllBase()

  return createElysiaCore({
    port: PORT,
    logger,
    isHealthy: () => routerProvider.ready,
    swaggerOptions: {
      path: 'docs',
      exclude: ['/docs', '/docs/json', '/health'],
      documentation: {
        info: {
          title: 'Ooga Booga Router V1 API Documentation',
          description: 'API documentation for the Ooga Booga Router',
          version: '1.0.0',
          termsOfService: 'https://app.oogabooga.io/terms-of-use',
        },
        components: {
          securitySchemes: {
            bearer: {
              type: 'http',
              scheme: 'bearer',
            },
          },
        },
        servers: IS_PROD
          ? CHAIN_ID === ChainId.BERACHAIN_CARTIO
            ? [
                {
                  url: CARTIO_PROD_DOMAIN,
                  description: 'cArtio API',
                },
              ]
            : [{ url: BARTIO_PROD_DOMAIN, description: 'bArtio API' }]
          : [],
        externalDocs: {
          url: 'https://docs.oogabooga.io',
          description: 'Ooga Booga Documentation',
        },
        tags: [
          {
            name: 'Tokens',
          },
          {
            name: 'Approve',
          },
          {
            name: 'Swap API',
          },
          {
            name: 'Price API',
          },
          {
            name: 'Liquidity Sources',
          },
        ],
      },
    },
    prefix: '',
  }).use(v1)
}

createDummyAPIIfInPREnv(PORT, '', start)

export type App = Awaited<ReturnType<typeof start>>
