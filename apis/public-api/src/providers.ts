import { ExtractorClient, PriceProvider } from '@oogabooga/router'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  EXTRACTOR_SERVER,
  POOL_UPDATE_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
} from './config'

const extractorClient = new ExtractorClient({
  chainId: CHAIN_ID,
  extractorServer: EXTRACTOR_SERVER,
  poolUpdateInterval: POOL_UPDATE_INTERVAL,
  requestedPairsUpdateInterval: REQUESTED_PAIRS_UPDATE_INTERVAL,
  broadcastUrl: BROADCAST_URL,
  enablePoolWatching: ENABLE_POOL_WATCHING,
  poolWatcherCheckInterval: POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  poolWatcherCheckTimeout: POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
})

const priceProvider = new PriceProvider(extractorClient)

export { extractorClient, priceProvider }
