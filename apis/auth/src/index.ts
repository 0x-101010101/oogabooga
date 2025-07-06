import { createElysiaCore } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config.js'

logger.init('auth-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

import bearer from '@elysiajs/bearer'
import { Analytics } from '@oogabooga/analytics'
import { hashApiKey } from '@oogabooga/auth'
import { and } from '@oogabooga/database'
import { cache, cachePro } from './cache'
import { db } from './db'

const analytics = new Analytics('auth-api', db)

export const verifyAuthPro = async (
  token: string,
): Promise<string | undefined> => {
  const hashedApiKey = hashApiKey(token)
  if (cachePro.has(hashedApiKey)) {
    return hashedApiKey
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: (apiKeys, { eq }) =>
      and(eq(apiKeys.hashedApiKey, hashedApiKey), eq(apiKeys.tier, 'pro')),
  })
  if (!res) {
    return
  }

  cachePro.add(hashedApiKey)
  return hashedApiKey
}

export const verifyAuth = async (
  token: string,
): Promise<string | undefined> => {
  const hashedApiKey = hashApiKey(token)
  if (cache.has(hashedApiKey)) {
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

  cache.add(hashedApiKey)
  return hashedApiKey
}

createElysiaCore({
  logger,
  prefix: '',
})
  .use(bearer())
  .get('/auth', async (c) => {
    if (!c.bearer) {
      return c.error(401, 'Unauthorized')
    }

    const start = performance.now()
    const hashedApiKey = await verifyAuth(c.bearer)
    logger.info(`Time passed ${performance.now() - start}`)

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
  .get('/auth/pro', async (c) => {
    if (!c.bearer) {
      return c.error(401, 'Unauthorized')
    }

    const start = performance.now()
    const hashedApiKey = await verifyAuthPro(c.bearer)
    logger.info(`Time passed ${performance.now() - start}`)

    if (!hashedApiKey) {
      return c.error(401, 'Unauthorized')
    }

    analytics.saveUsageData({
      clientIp: c.request.headers.get('x-forwarded-for') ?? 'unknown',
      clientUniqueId: hashedApiKey,
      // TODO: handle metrics of response codes
      // responseCode: c.set.status?.toString() || '200',
      route: c.request.headers.get('x-forwarded-uri') ?? 'unknown',
      time: new Date(),
    })

    return 'ok'
  })
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)
