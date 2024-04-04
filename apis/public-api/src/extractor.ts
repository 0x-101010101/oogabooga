import { ExtractorClient } from '@oogabooga/router'
import {
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
} from './config'

const client = new ExtractorClient(
  CHAIN_ID,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
)

export { client }
