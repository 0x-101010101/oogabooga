import { treaty } from '@oogabooga/core/edenTreaty'
import type { IndexerAPI } from '@oogabooga/indexer/types'
import type { PublicAPI } from '@oogabooga/public-api/types'
import { CONFIG } from '@/config/env'

const indexerAPIClient = treaty<IndexerAPI>(CONFIG.OB_API_BASE_URL)
const publicAPIClient = treaty<PublicAPI>(CONFIG.PUBLIC_API_BASE_URL)

export const getTokenPrices = async () => {
  const { data, error } = await publicAPIClient.v1.prices.get({
    query: { currency: 'USD' },
  })

  if (error) {
    throw error
  }

  if (!data) {
    throw new Error('Token prices empty response')
  }

  return data.reduce(
    (acc, { address, price }) => {
      acc[address.toLowerCase()] = price
      return acc
    },
    {} as Record<string, number>,
  )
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
