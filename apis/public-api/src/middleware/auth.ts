import { eq } from 'drizzle-orm'
import { bearerAuth } from 'hono/bearer-auth'
import { hashApiKey } from '~/api-keys'
import { cache } from '~/cache'
import { db } from '~/db'
import { apiKeys } from '~/db/schema'

export const apiAuth = bearerAuth({
  verifyToken: async (token) => {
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
  },
})
