import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { ioredis } from '@oogabooga/router'
import type { ChainId } from 'sushi/chain'
import { isOBRouterSupportedChainId } from 'sushi/config'

// If extractor is not available - stop to provide routing after this time (ms)
export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = (_chainId: ChainId) => 1_000

// How often to update gas prices from public client
export const GAS_PRICE_UPDATE_INTERVAL = 6_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = (_chainId: ChainId) => 120_000

export const {
  PORT,
  NODE_ENV,
  CHAIN_ID,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL,
  EXTRACTOR_SERVER,
  REDIS_URL,
  ENABLE_CACHE,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  RPC_URL: z.string().url(),
  EXTRACTOR_SERVER: z.string().url(),
  REDIS_URL: z.string().url(),
  // coerce.boolean doesnt work by default: https://github.com/colinhacks/zod/discussions/3329
  ENABLE_CACHE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((x) => x === 'true'),
})

export const ROUTER_CONFIG: Record<number, Record<string, any>> = {
  // [ChainId.BSC]: {
  //   experimantalPriceIncrementalMode: true, // Only prices of changed pools are recalculated
  //   checkPricesIncrementalModeCorrectness: true, // if experimantalPriceIncrementalMode then make correctness check (resourcefull)
  // },
}

export const redis = new ioredis.Redis(REDIS_URL)
