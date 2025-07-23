import path from 'node:path'
import {
  getEnvVarsWithBase,
  routerConfig,
  zPort,
} from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { isOBRouterSupportedChainId } from '@oogabooga/graph/config'
import { ioredis } from '@oogabooga/router'

// If extractor is not available - stop to provide routing after this time (ms)
export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = (_chainId: ChainId) => 1_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = (_chainId: ChainId) => 60_000

export const POOL_WATCHER_HEALTH_CHECK_INTERVAL = 1_000
export const POOL_WATCHER_HEALTH_CHECK_TIMEOUT = 5_000

export const {
  PORT,
  NODE_ENV,
  CHAIN_ID,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  EXTRACTOR_SERVER,
  REDIS_URL,
  ENABLE_CACHE,
  ENABLE_POOL_WATCHING,
  BROADCAST_URL,
  ENABLE_WORKERS,
  NUM_WORKERS,
  MIN_WORKERS,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  EXTRACTOR_SERVER: z.string().url(),
  REDIS_URL: z.string().url(),
  ENABLE_CACHE: zBoolean({ defaultValue: true }),
  ENABLE_WORKERS: zBoolean({ defaultValue: false }),
  MIN_WORKERS: z.coerce.number().min(1).int().default(1),
  NUM_WORKERS: z.coerce.number().min(1).int(),
  ENABLE_POOL_WATCHING: zBoolean({ defaultValue: false }),
  BROADCAST_URL: z.string().url(),
})

export const COMPETITOR_FEE_ENABLED = CHAIN_ID !== ChainId.HYPER_EVM
export const ALL_TOKENS_AS_BASE = CHAIN_ID === ChainId.HYPER_EVM

export const workerPath =
  NODE_ENV === 'local'
    ? path.resolve(__dirname, './worker/worker.js')
    : './worker/worker.ts'

export const IS_PROD = NODE_ENV === 'production'

export const ROUTER_CONFIG: Record<number, Record<string, unknown>> = {
  // [ChainId.BSC]: {
  //   experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
  //   checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  // },
}

export const redis = new ioredis.Redis(REDIS_URL)

export const OB_FLOW = CHAIN_ID === ChainId.HYPER_EVM ? 35 : undefined

export const BLACKLIST_POOLS = routerConfig[CHAIN_ID].blacklistPools
