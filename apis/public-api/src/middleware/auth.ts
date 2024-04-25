import { schema } from '@oogabooga/database'
import { eq } from 'drizzle-orm'
import { hashApiKey } from '~/api-keys'
import { cache } from '~/cache'
import { db } from '~/db'

export const verifyAuth = async (token: string) => {
  const hashedApiKey = await hashApiKey(token)
  if (cache.get(hashedApiKey)) {
    return true
  }
  const res = await db.query.apiKeys.findFirst({
    columns: {
      hashedApiKey: true,
    },
    where: eq(schema.apiKeys.hashedApiKey, hashedApiKey),
  })
  if (res) {
    cache.set(hashedApiKey, true)
    return true
  }
  return false
}
