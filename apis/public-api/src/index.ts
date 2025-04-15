import { createDummyAPIIfInPREnv } from '@oogabooga/core/dummyApi'
import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  IS_PROD,
  PORT,
  PROD_DOMAIN,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
} from './config'

logger.init('public-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)
import { v1 } from './handlers'
import { extractorClient, priceProvider } from './providers'

export function getElysiaClient() {
  return createElysiaCore({
    logger,
    isHealthy: () => extractorClient.ready,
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
        servers: IS_PROD ? [PROD_DOMAIN[CHAIN_ID]] : [],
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

async function start() {
  await extractorClient.start()
  priceProvider.updatePriceForAllBase()
  return getElysiaClient()
}

const app = await createDummyAPIIfInPREnv('', start)

app.listen(PORT)

logger.info(`Server is running on port ${PORT}`)
