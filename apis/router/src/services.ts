import {} from 'node:path'
import type { PublicClientConfigChainIds } from '@oogabooga/graph/config'
import { ExtractorClient, PriceProvider } from '@oogabooga/router'
import WorkerPool from '@oogabooga/router/src/worker/worker-pool'
import {
  BROADCAST_URL,
  CHAIN_ID,
  ENABLE_POOL_WATCHING,
  ENABLE_WORKERS,
  EXTRACTOR_SERVER,
  NUM_WORKERS,
  POOL_UPDATE_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  REQUESTED_PAIRS_UPDATE_INTERVAL,
  ROUTER_CONFIG,
  workerPath,
} from './config'

export const workerPool = new WorkerPool(
  workerPath,
  ENABLE_WORKERS,
  Number(NUM_WORKERS),
)

export const extractorClient = new ExtractorClient({
  chainId: CHAIN_ID as PublicClientConfigChainIds,
  extractorServer: EXTRACTOR_SERVER,
  poolUpdateInterval: POOL_UPDATE_INTERVAL(CHAIN_ID),
  requestedPairsUpdateInterval: REQUESTED_PAIRS_UPDATE_INTERVAL(CHAIN_ID),
  enablePoolWatching: ENABLE_POOL_WATCHING,
  poolWatcherCheckInterval: POOL_WATCHER_HEALTH_CHECK_INTERVAL,
  poolWatcherCheckTimeout: POOL_WATCHER_HEALTH_CHECK_TIMEOUT,
  broadcastUrl: BROADCAST_URL,
  workerPool: workerPool,
})

export const priceProvider = new PriceProvider(
  extractorClient,
  ROUTER_CONFIG[CHAIN_ID],
)
