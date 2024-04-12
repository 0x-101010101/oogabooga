import { ExtractorClient, GasPriceProvider } from '@oogabooga/router'
import { client } from './client'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  GAS_PRICE_UPDATE_INTERVAL,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
} from './config'

const extractor = new ExtractorClient(
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
)

const gasPriceProvider = new GasPriceProvider(client, GAS_PRICE_UPDATE_INTERVAL)

export { extractor, gasPriceProvider }
