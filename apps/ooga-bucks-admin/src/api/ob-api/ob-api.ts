import { treaty } from '@oogabooga/core/edenTreaty'
import type { InfoApi } from '@oogabooga/info-api'
import { CONFIG } from '@/config/env'

const infoClient = treaty<InfoApi>(`${CONFIG.OB_API_BASE_URL}`)

export const getNotificationsList = async () => {
  const result = await infoClient.info.notifications.get()

  if (result.error) {
    throw new Error(result.error.value as string)
  }

  return result.data
}

export const deleteNotification = async (apiKey: string, id: number) => {
  const result = await infoClient.info.admin.delete.post(
    {
      id,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    },
  )

  if (result.error) {
    throw new Error(result.error.value.message)
  }

  return result.data
}

export const createNotification = async (
  apiKey: string,
  header: string,
  message: string,
) => {
  const result = await infoClient.info.admin.create.post(
    {
      header,
      message,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    },
  )

  if (result.error) {
    throw new Error(result.error.value.message)
  }

  return result.data
}
