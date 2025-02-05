import { ExtractorClient } from '@oogabooga/router'

import { createHistoricalPricingDb } from '@oogabooga/database'
import { PriceProvider } from '@oogabooga/historical-pricing'
import { PriceHistoryRepository } from '@oogabooga/historical-pricing/src/repository'
import {
  BLOCK_PRCOCESS_INTERVAL,
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  PRICING_DATABASE_URL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
} from '../config/config'
import { RequestStatistics } from './RequestStatistics'

export const extractorClient = new ExtractorClient(
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL(CHAIN_ID),
  REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
)
export const pricingDb = createHistoricalPricingDb(PRICING_DATABASE_URL)

export const priceProvider = new PriceProvider(
  extractorClient,
  pricingDb,
  BLOCK_PRCOCESS_INTERVAL(CHAIN_ID),
)

export const repo = new PriceHistoryRepository(pricingDb, CHAIN_ID)

export const priceStatistics = new RequestStatistics('PricesV2', 60_000)
