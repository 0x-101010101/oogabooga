import { logger } from '@oogabooga/core/logger'
import {
  ExtractorClient,
  PriceProvider,
  workerPool as workerpool,
} from '@oogabooga/router'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  EXTRACTOR_SERVER,
  MIN_WORKERS,
  NUM_WORKERS,
  POOL_UPDATE_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  ROUTER_CONFIG,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  workerPath,
} from './config'

// Logger init here otherwise worker pool start crashes
logger.init('public-api', CHAIN_ID.toString(), SENTRY_DSN, SENTRY_ENVIRONMENT)

export const workerPool = workerpool.pool(workerPath, {
  minWorkers: MIN_WORKERS,
  maxWorkers: NUM_WORKERS,
  emitStdStreams: false,
  onCreateWorker: (arg) => {
    logger.info('Worker created')
    return arg
  },
  onTerminateWorker: (arg) => {
    logger.info('Worker terminated')
    return arg
  },
  workerType: 'thread',
})

const extractorClient = new ExtractorClient({
  chainId: CHAIN_ID,
  extractorServer: EXTRACTOR_SERVER,
  poolUpdateInterval: POOL_UPDATE_INTERVAL,
  requestedPairsUpdateInterval: REQUESTED_PAIRS_UPDATE_INTERVAL,
  broadcastUrl: BROADCAST_URL,
  enablePoolWatching: ENABLE_POOL_WATCHING,
  poolWatcherCheckInterval: POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  poolWatcherCheckTimeout: POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  routerConfig: ROUTER_CONFIG,
})

const priceProvider = new PriceProvider(extractorClient, ROUTER_CONFIG)

export { extractorClient, priceProvider }
