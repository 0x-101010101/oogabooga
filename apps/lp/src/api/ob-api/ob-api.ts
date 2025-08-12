import { treaty } from '@oogabooga/core/edenTreaty'
import type { IndexerAPI } from '@oogabooga/indexer/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { CONFIG } from '@/config/env'

const indexerAPIClient = treaty<IndexerAPI>(CONFIG.OB_API_BASE_URL)
const routerAPIClient = treaty<RouterAPI>(CONFIG.OB_API_BASE_URL)

export const getTokenPrices = async () => {
  const { data, error } = await routerAPIClient.route.price.v1.get({
    query: {},
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data
}

export const getAnalytics = async () => {
  const { data, error } =
    await indexerAPIClient.indexer.analytics.general[
      'landing-page-combined'
    ].get()

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data
}
