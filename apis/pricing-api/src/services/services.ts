import {} from '@oogabooga/router'
import type { PublicClientConfigChainIds } from 'sushi/config'

import {
  HistoricalPriceProvider,
  PriceProvider,
} from '@oogabooga/historical-pricing'
import {
  BLOCK_PRCOCESS_INTERVAL,
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  PRICING_DATABASE_URL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  RPC_URL,
} from '../config/config'

export const historicalPriceprovider = new HistoricalPriceProvider(
  CHAIN_ID as PublicClientConfigChainIds,
  `https://${EXTRACTOR_SERVER}` as string,
  POOL_UPDATE_INTERVAL(CHAIN_ID),
  REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
  RPC_URL,
)

export const priceProvider = new PriceProvider(
  historicalPriceprovider.extractorClient,
  historicalPriceprovider.logFilter,
  PRICING_DATABASE_URL,
  BLOCK_PRCOCESS_INTERVAL(CHAIN_ID),
)
