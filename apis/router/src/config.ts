import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import type { ChainId } from '@oogabooga/graph/chain'
import { isOBRouterSupportedChainId } from '@oogabooga/graph/config'
import { ioredis } from '@oogabooga/router'

// If extractor is not available - stop to provide routing after this time (ms)
export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = (_chainId: ChainId) => 1_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = (_chainId: ChainId) => 120_000

export const POOL_WATCHER_HEALTH_CHECK_INTERVAL = 1_000
export const POOL_WATCHER_HEALTH_CHECK_TIMEOUT = 4_000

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
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  EXTRACTOR_SERVER: z.string().url(),
  REDIS_URL: z.string().url(),
  ENABLE_CACHE: zBoolean({ defaultValue: true }),
  ENABLE_POOL_WATCHING: zBoolean({ defaultValue: false }),
})

export const IS_PROD = NODE_ENV === 'production'

export const ROUTER_CONFIG: Record<number, Record<string, any>> = {
  // [ChainId.BSC]: {
  //   experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
  //   checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  // },
}

export const redis = new ioredis.Redis(REDIS_URL)
export const redisSub = new ioredis.Redis(REDIS_URL)
