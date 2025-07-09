import { edenTreaty } from '@oogabooga/core/edenTreaty'
import type { IndexerAPI } from '@oogabooga/indexer/types'
import type { RouterAPI } from '@oogabooga/router-api/types'
import { CONFIG, DEFAULT_CHAIN_ID } from '@/config/env'

const indexerAPIClient = edenTreaty<IndexerAPI>(CONFIG.OB_API_BASE_URL)
const routerAPIClient = edenTreaty<RouterAPI>(CONFIG.OB_API_BASE_URL)

export const getTokenPrices = async () => {
  const { data, error } = await routerAPIClient.route.price.v1.get({
    $query: {},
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
  const generalAnalyticsResponse =
    await indexerAPIClient.indexer.analytics.general['landing-page'].get({
      $query: { chainId: DEFAULT_CHAIN_ID },
    })

  const { data: generalAnalyticsData, error: generalAnalyticsError } =
    generalAnalyticsResponse

  if (generalAnalyticsError) {
    throw generalAnalyticsData
  }

  if (!generalAnalyticsData) {
    throw new Error('General analytics empty response')
  }

  const data = {
    totalUsers: generalAnalyticsData.totalUsers,
    totalVolume: generalAnalyticsData.totalVolume,
    integrations: generalAnalyticsData.integrations,
  }

  return data
}
