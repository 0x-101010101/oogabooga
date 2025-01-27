import { PriceProvider, RouterProvider } from '@oogabooga/router'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  GAS_PRICE_UPDATE_INTERVAL,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  RPC_URL,
  RPC_URL_KEY,
} from './config'

const routerProvider = new RouterProvider(
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  RPC_URL,
  RPC_URL_KEY,
  GAS_PRICE_UPDATE_INTERVAL,
)

const priceProvider = new PriceProvider(routerProvider.extractorClient)

export { routerProvider, priceProvider }
