import { CONFIG } from '@/config/env'
import { edenTreaty } from '@elysiajs/eden'
import type { IndexerAPI } from '@oogabooga/indexer/src/types'
import type { RouterAPI } from '@oogabooga/router-api/src/types'

const indexerAPIClient = edenTreaty<IndexerAPI>(CONFIG.OB_API_BASE_URL)
const routerAPIClient = edenTreaty<RouterAPI>(CONFIG.OB_API_BASE_URL)

export const getTokenPrices = async () => {
  const { data, error } = await routerAPIClient.route.price.v1['80084']!.get({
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
  const [generalAnalyticsResponse, statsResponse] = await Promise.all([
    indexerAPIClient.indexer.analytics.general.get({ $query: {} }),
    indexerAPIClient.indexer.stats.get({}),
  ])

  const { data: generalAnalyticsData, error: generalAnalyticsError } =
    generalAnalyticsResponse
  const { data: statsData, error: statsError } = statsResponse

  if (generalAnalyticsError || statsError) {
    throw generalAnalyticsData || statsError
  }

  if (!generalAnalyticsData || !statsData) {
    throw new Error('General analytics empty response')
  }

  const data = {
    totalUsers: generalAnalyticsData.totalUsers,
    totalVolume: statsData.totalVolume,
    integrations: statsData.integrations,
  }

  return data
}
