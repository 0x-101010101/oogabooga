import bearer from '@elysiajs/bearer'
import { hashApiKey } from '@oogabooga/auth'
import { Elysia } from '@oogabooga/core/elysia'
import {
  oogaBuckApiKeys,
  rewardAuthorApiKeys,
} from '@oogabooga/database/src/schema/main-schema'
import { count, eq } from 'drizzle-orm'
import { db } from './db'

export const auth = new Elysia()
  .use(bearer())
  .derive({ as: 'scoped' }, ({ bearer, error }) => {
    if (!bearer) {
      return error('Unauthorized')
    }
    return {
      hashedApiKey: hashApiKey(bearer),
    }
  })
  .onBeforeHandle({ as: 'scoped' }, async ({ hashedApiKey, error }) => {
    const [res] = await db
      .select({ count: count() })
      .from(oogaBuckApiKeys)
      .where(eq(oogaBuckApiKeys.hashedApiKey, hashedApiKey))
    if (res.count === 0) {
      return error('Unauthorized')
    }
  })

export const addRewardAuthorApiKey = async (
  rewardCode: string,
  oogaBuckHashedApiKey: string,
) =>
  db
    .insert(rewardAuthorApiKeys)
    .values([{ rewardCode, oogaBuckHashedApiKey }])
    .execute()
