import { ExtractorClient, PriceProvider } from '@oogabooga/router'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
} from './config'

const extractorClient = new ExtractorClient(
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
)

const priceProvider = new PriceProvider(extractorClient)

export { extractorClient, priceProvider }
