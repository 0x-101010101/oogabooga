import { treaty } from '@oogabooga/core/edenTreaty'
import type { PublicAPI } from '@oogabooga/public-api/types'

export const getPublicAPIClient = (url: string) => treaty<PublicAPI>(url)

export type PublicAPIClient = ReturnType<typeof getPublicAPIClient>
