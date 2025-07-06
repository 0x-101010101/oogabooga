import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { InfoApi } from '@oogabooga/info-api'
import { CONFIG } from '@/config/env'

const infoClient = edenTreaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)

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
