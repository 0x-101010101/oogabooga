import { bearer } from '@elysiajs/bearer'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { hashApiKey } from '~/api-keys'
import { cache } from '~/cache'
import { db } from '~/db'
import { apiKeys } from '~/db/schema'

export const verifyAuth = async (token: string) => {
  const hashedApiKey = await hashApiKey(token)
  if (cache.get(hashedApiKey)) {
    console.log('Cache hit')
    return true
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: eq(apiKeys.hashedApiKey, hashedApiKey),
  })
  if (res) {
    cache.set(hashedApiKey, true)
    return true
  }
  return false
}

export const apiAuth = new Elysia()
  .use(bearer())
  // Scoped ensures that it will apply the checking around the scope this plugin is being used
  .onBeforeHandle({ as: 'scoped' }, ({ bearer }) => {
    if (!bearer) {
      return 'Unauthorized'
    }
    if (!verifyAuth(bearer)) {
      return 'Unauthorized'
    }
  })
