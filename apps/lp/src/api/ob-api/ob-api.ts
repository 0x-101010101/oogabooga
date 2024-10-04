import { CONFIG } from '@/config/env'
import { edenTreaty } from '@elysiajs/eden'
import type { IndexerAPI } from '@oogabooga/indexer/src/types'
import type { RouterAPI } from '@oogabooga/router-api/src/types'

const indexerAPIClient = edenTreaty<IndexerAPI>(CONFIG.OB_API_BASE_URL)
const routerAPIClinet = edenTreaty<RouterAPI>(CONFIG.OB_API_BASE_URL)

export const getStats = async () => {
  const { data, error } = await indexerAPIClient.indexer.stats.get({})

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Stats empty response')
  }

  return data
}

export const getTokenPrices = async () => {
  const { data, error } = await routerAPIClinet.route.price.v1['80084']!.get({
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
