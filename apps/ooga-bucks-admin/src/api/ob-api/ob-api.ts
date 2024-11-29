import { CONFIG } from '@/config/env'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { InfoApi } from '@oogabooga/info-api'
import type { OogaBucksAPI } from '@oogabooga/oogabucks-api/src/type'

const oogaBucksClient = edenTreaty<OogaBucksAPI>(`${CONFIG.OOGA_BUCKS_API}`)
const infoClient = edenTreaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)

export const fetchCode = async (apiKey: string) => {
  const result = await oogaBucksClient.rewards.code.post({
    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  })

  if (result.error) {
    throw new Error(result.error.message)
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
    throw new Error(result.error.message)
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
    throw new Error(result.error.message)
  }

  return result.data
}

export const getNotificationsList = async () => {
  const result = await infoClient.info.notifications.get()

  if (result.error) {
    throw new Error(result.error.message)
  }

  return result.data
}

export const deleteNotification = async (apiKey: string, id: number) => {
  const result = await infoClient.info.admin.delete.post({
    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    id,
  })

  if (result.error) {
    throw new Error(result.error.message)
  }

  return result.data
}

export const createNotification = async (
  apiKey: string,
  header: string,
  message: string,
) => {
  const result = await infoClient.info.admin.create.post({
    $headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    header,
    message,
  })

  if (result.error) {
    throw new Error(result.error.message)
  }

  return result.data
}
