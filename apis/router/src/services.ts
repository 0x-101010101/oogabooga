import type { PublicClientConfigChainIds } from '@oogabooga/graph/config'
import { ExtractorClient, PriceProvider } from '@oogabooga/router'

import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  ROUTER_CONFIG,
} from './config'

export const extractorClient = new ExtractorClient(
  CHAIN_ID as PublicClientConfigChainIds,
  EXTRACTOR_SERVER as string,
  POOL_UPDATE_INTERVAL(CHAIN_ID),
  REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
)

export const priceProvider = new PriceProvider(
  extractorClient,
  ROUTER_CONFIG[CHAIN_ID],
)
