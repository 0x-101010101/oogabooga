import crypto from 'node:crypto'
import bearer from '@elysiajs/bearer'
import { Elysia } from '@oogabooga/core/elysia'
import type { Db } from '@oogabooga/database'
import { oogaBuckApiKeys } from '@oogabooga/database/src/schema/main-schema'
import { count, eq } from 'drizzle-orm'

export const createApiKey = async () => {
  const apiKey = crypto.randomBytes(32).toString('base64url')
  return {
    plain: apiKey,
    hashed: hashApiKey(apiKey),
  }
}

export const hashApiKey = (apiKey: string) => {
  const hasher = new Bun.CryptoHasher('sha512-256')
  hasher.update(apiKey)
  return hasher.digest('base64')
}

export const verifyApiKey = (apiKey: string, hashedApiKey: string) => {
  return hashApiKey(apiKey) === hashedApiKey
}

export const auth = (db: Db) =>
  new Elysia()
    .use(bearer())
    .decorate({ db })
    .derive({ as: 'scoped' }, ({ bearer, error }) => {
      if (!bearer) {
        return error('Unauthorized')
      }
      return {
        hashedApiKey: hashApiKey(bearer),
      }
    })
    .onBeforeHandle({ as: 'scoped' }, async ({ db, hashedApiKey, error }) => {
      const [res] = await db
        .select({ count: count() })
        .from(oogaBuckApiKeys)
        .where(eq(oogaBuckApiKeys.hashedApiKey, hashedApiKey))
      if (res.count === 0) {
        return error('Unauthorized')
      }
    })
