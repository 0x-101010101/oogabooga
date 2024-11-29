import { rewardAuthorApiKeys } from '@oogabooga/database/src/schema/main-schema'
import { db } from './db'

export const addRewardAuthorApiKey = async (
  rewardCode: string,
  oogaBuckHashedApiKey: string,
) =>
  db
    .insert(rewardAuthorApiKeys)
    .values([{ rewardCode, oogaBuckHashedApiKey }])
    .execute()
