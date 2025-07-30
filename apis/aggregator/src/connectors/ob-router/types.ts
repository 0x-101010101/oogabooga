import { treaty } from '@oogabooga/core/edenTreaty'
import type { RouterAPI } from '@oogabooga/router-api/types'

export const getRouterAPIClient = (url: string) => treaty<RouterAPI>(url)

export type RouterAPIClient = ReturnType<typeof getRouterAPIClient>
