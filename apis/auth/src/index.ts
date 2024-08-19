import { logger } from '@oogabooga/utils'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'
logger.init('auth-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

import bearer from '@elysiajs/bearer'
import { cors } from '@elysiajs/cors'
import { Analytics } from 'analytics'
import { Elysia } from 'elysia'
import { hashApiKey } from './api-keys/index.js'
import { cache } from './cache.js'
import { db } from './db.js'

const analytics = new Analytics('public-api', db)

export const verifyAuth = async (
  token: string,
): Promise<string | undefined> => {
  const hashedApiKey = hashApiKey(token)
  if (cache.get(hashedApiKey)) {
    return hashedApiKey
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: (apiKeys, { eq }) => eq(apiKeys.hashedApiKey, hashedApiKey),
  })
  if (!res) {
    return
  }

  cache.set(hashedApiKey, true)
  return hashedApiKey
}

new Elysia()
  .get('/health', () => 'ok')
  .use(bearer())
  .get('/auth', async (c) => {
    if (!c.bearer) {
      return c.error(401, 'Unauthorized')
    }

    const hashedApiKey = await verifyAuth(c.bearer)

    if (!hashedApiKey) {
      return c.error(401, 'Unauthorized')
    }

    analytics.saveUsageData({
      // TODO: handle advanced logging with IP tracking
      clientIp: c.request.headers.get('x-forwarded-for') ?? 'unknown',
      //   c.request.headers.get('x-real-ip') ||
      //   c.request.headers.get('x-client-ip') ||
      //   c.request.headers.get('x-cluster-client-ip') ||
      //   c.request.headers.get('x-via') ||
      //   c.request.headers.get('x-forwarded') ||
      //   c.request.headers.get('forwarded-for') ||
      //   c.request.headers.get('real-ip') ||
      //   c.request.headers.get('client-ip') ||
      //   c.request.headers.get('cluster-client-ip') ||
      //   c.request.headers.get('via') ||
      //   c.request.headers.get('forwarded') ||
      //   'unknown',
      clientUniqueId: hashedApiKey,
      // TODO: handle metrics of response codes
      // responseCode: c.set.status?.toString() || '200',
      route: c.headers['x-forwarded-uri'] ?? 'unknown',
      time: new Date(),
    })

    return 'ok'
  })
  .use(cors())
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)
