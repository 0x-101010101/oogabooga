import { PriceProvider, RouterProvider } from '@oogabooga/router'
import type { PublicClientConfigChainIds } from 'sushi/config'

import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  GAS_PRICE_UPDATE_INTERVAL,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  ROUTER_CONFIG,
  RPC_URL,
  RPC_URL_KEY,
} from './config'

export const routerProvider = new RouterProvider(
  CHAIN_ID as PublicClientConfigChainIds,
  EXTRACTOR_SERVER as string,
  POOL_UPDATE_INTERVAL(CHAIN_ID),
  REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
  RPC_URL,
  RPC_URL_KEY,
  GAS_PRICE_UPDATE_INTERVAL,
)

export const priceProvider = new PriceProvider(
  routerProvider.extractorClient,
  ROUTER_CONFIG[CHAIN_ID],
)
