import { CONFIG } from '@/config/env'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { OogaBucksAPI } from '@oogabooga/oogabucks-api/src/type'

const oogaBucksClient = edenTreaty<OogaBucksAPI>(`${CONFIG.OOGA_BUCKS_API}`)

export const fetchCode = async (apiKey: string) => {
  const result = await oogaBucksClient.rewards.code.post({
    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  })

  if (result.error) {
    throw new Error('Error getting code')
  }

  if (!result.data) {
    throw new Error('Empty code response')
  }

  return result.data
}

export const postTweet = async (
  apiKey: string,
  code: string,
  tweetId: string,
) => {
  const result = await oogaBucksClient.rewards.register.post({
    code,
    tweetId,

    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  })

  if (result.error) {
    throw new Error('Error registering tweet')
  }

  if (!result.data) {
    throw new Error('Empty register tweet response')
  }

  return result.data
}

export const triggerCronTask = async (apiKey: string) => {
  const result = await oogaBucksClient.cron.trigger.put({
    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  })

  if (result.error) {
    throw new Error('Error triggering cron task')
  }

  return result.data
}
