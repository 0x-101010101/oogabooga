import path from 'node:path'
import {
  getEnvVarsWithBase,
  routerConfig,
  zPort,
} from '@oogabooga/config-manager'
import { treaty } from '@oogabooga/core/edenTreaty'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'
import {
  type ExtractorSupportedChainId,
  isOBRouterSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  OB_ROUTER_ADDRESS,
} from '@oogabooga/graph/config'
import { ioredis } from '@oogabooga/router'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import type { Address } from 'viem'
// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = 3_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = 120_000

export const POOL_WATCHER_HEALTH_CHECK_INTERVAL = 1_000
export const POOL_WATCHER_HEALTH_CHECK_TIMEOUT = 5_000

export const {
  PORT,
  NODE_ENV,
  CHAIN_ID,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL,
  EXTRACTOR_SERVER,
  TOKEN_LIST_API,
  REDIS_URL,
  ENABLE_CACHE,
  BROADCAST_URL,
  ENABLE_POOL_WATCHING,
  ENABLE_WORKERS,
  MIN_WORKERS,
  NUM_WORKERS,
} = getEnvVarsWithBase({
  PORT: zPort(83),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  RPC_URL: z.string().url(),
  EXTRACTOR_SERVER: z.string().url(),
  TOKEN_LIST_API: z.string().url(),
  REDIS_URL: z.string().url(),
  ENABLE_CACHE: zBoolean({ defaultValue: true }),
  ENABLE_WORKERS: zBoolean({ defaultValue: false }),
  MIN_WORKERS: z.coerce.number().min(1).int().default(1),
  NUM_WORKERS: z.coerce.number().min(1).int(),
  BROADCAST_URL: z.string().url(),
  ENABLE_POOL_WATCHING: zBoolean({ defaultValue: false }),
})

export const ROUTER_ADDRESS: Address = OB_ROUTER_ADDRESS[CHAIN_ID]
export const EXECUTOR_ADDRESS: Address = OB_EXECUTOR_ADDRESS[CHAIN_ID]
export const IS_PROD = NODE_ENV === 'production'

export const COMPETITOR_FEE_ENABLED = CHAIN_ID !== ChainId.HYPER_EVM
export const ALL_TOKENS_AS_BASE = CHAIN_ID === ChainId.HYPER_EVM

export const workerPath =
  NODE_ENV === 'local'
    ? path.resolve(__dirname, './worker/worker.js')
    : './worker/worker.ts'

export const PROD_DOMAIN: Record<
  ExtractorSupportedChainId,
  { url: string; description: string }
> = {
  [ChainId.BERACHAIN]: {
    url: 'https://mainnet.api.oogabooga.io',
    description: 'Mainnet API',
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    url: 'https://bepolia.api.oogabooga.io',
    description: 'Bepolia API',
  },
  [ChainId.HYPER_EVM]: {
    url: 'https://hyperevm.api.oogabooga.io',
    description: 'HyperEVM API',
  },
}

export const tokenListApi = treaty<TokenListAPI>(TOKEN_LIST_API)

export const redis = new ioredis.Redis(REDIS_URL)

export const OB_FLOW = CHAIN_ID === ChainId.HYPER_EVM ? 35 : undefined

export const DEFAULT_BLACKLIST_POOLS = routerConfig[CHAIN_ID].blacklistPools
