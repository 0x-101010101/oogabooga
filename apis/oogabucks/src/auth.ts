import bearer from '@elysiajs/bearer'
import { hashApiKey } from '@oogabooga/auth'
import {
  oogaBuckApiKeys,
  rewardAuthorApiKeys,
} from '@oogabooga/database/src/schema/main-schema'
import { Elysia } from '@oogabooga/utils'
import { count, eq } from 'drizzle-orm'
import { MAX_API_KEY_USAGE } from './config'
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

export const checkRateLimit = async (hashedApiKey: string) => {
  const [res] = await db
    .select({ count: count() })
    .from(oogaBuckApiKeys)
    .innerJoin(rewardAuthorApiKeys, () =>
      eq(
        oogaBuckApiKeys.hashedApiKey,
        rewardAuthorApiKeys.oogaBuckHashedApiKey,
      ),
    )
    .where(eq(oogaBuckApiKeys.hashedApiKey, hashedApiKey))
  return res.count < MAX_API_KEY_USAGE
}

export const addRewardAuthorApiKey = async (
  rewardCode: string,
  oogaBuckHashedApiKey: string,
) =>
  db
    .insert(rewardAuthorApiKeys)
    .values([{ rewardCode, oogaBuckHashedApiKey }])
    .execute()
