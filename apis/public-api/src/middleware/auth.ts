import bearer from '@elysiajs/bearer'
import { Analytics } from 'analytics'
import Elysia from 'elysia'
import { hashApiKey } from '~/api-keys'
import { cache } from '~/cache'
import { db } from '~/db'

const analytics = new Analytics('public-api', db)
export const verifyAuth = async (token: string) => {
  const hashedApiKey = hashApiKey(token)
  if (cache.get(hashedApiKey)) {
    return true
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: (apiKeys, { eq }) => eq(apiKeys.hashedApiKey, hashedApiKey),
  })
  if (res) {
    cache.set(hashedApiKey, true)
    return true
  }
  return false
}

export const apiAuth = new Elysia()
  .use(bearer())
  .onBeforeHandle({ as: 'scoped' }, async ({ bearer }) => {
    if (!bearer) {
      return 'Unauthorized'
    }

    if (!(await verifyAuth(bearer))) {
      return 'Unauthorized'
    }
  })
  .onAfterHandle({ as: 'scoped' }, async (ctx) => {
    if (ctx.bearer) {
      const hashedApiKey = hashApiKey(ctx.bearer)
      analytics.saveUsageData({
        clientIp:
          ctx.request.headers.get('x-forwarded-for') ||
          ctx.request.headers.get('x-real-ip') ||
          ctx.request.headers.get('x-client-ip') ||
          ctx.request.headers.get('x-cluster-client-ip') ||
          ctx.request.headers.get('x-via') ||
          ctx.request.headers.get('x-forwarded') ||
          ctx.request.headers.get('forwarded-for') ||
          ctx.request.headers.get('real-ip') ||
          ctx.request.headers.get('client-ip') ||
          ctx.request.headers.get('cluster-client-ip') ||
          ctx.request.headers.get('via') ||
          ctx.request.headers.get('forwarded') ||
          'unknown',
        clientUniqueId: hashedApiKey,
        responseCode: ctx.set.status?.toString() || '200',
        route: ctx.route,
        time: new Date(),
      })
    }
  })
