import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import { ioredis } from '@oogabooga/router'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import { ChainId } from 'sushi'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  OB_ROUTER_ADDRESS,
  isOBRouterSupportedChainId,
} from 'sushi/config'
import type { Address } from 'viem'

// How often to update pools from extractor
export const POOL_UPDATE_INTERVAL = 3_000

// How often to update gas prices from public client
export const GAS_PRICE_UPDATE_INTERVAL = 6_000

// How often to update requested pairs from extractor
export const REQUESTED_PAIRS_UPDATE_INTERVAL = 120_000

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
} = getEnvVarsWithBase({
  PORT: zPort(83),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  RPC_URL: z.string().url(),
  EXTRACTOR_SERVER: z.string().url(),
  TOKEN_LIST_API: z.string().url(),
  REDIS_URL: z.string().url(),
  ENABLE_CACHE: z.boolean().default(true),
})

export const ROUTER_ADDRESS: Address = OB_ROUTER_ADDRESS[CHAIN_ID]
export const EXECUTOR_ADDRESS: Address = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const IS_PROD = NODE_ENV === 'production'

export const PROD_DOMAIN: Record<
  ExtractorSupportedChainId,
  { url: string; description: string }
> = {
  [ChainId.BERACHAIN_ARTIO]: { url: '', description: '' },
  [ChainId.BERACHAIN]: {
    url: 'https://mainnet.api.oogabooga.io',
    description: 'Mainnet API',
  },
  [ChainId.BERACHAIN_BARTIO]: {
    url: 'https://bartio.api.oogabooga.io',
    description: 'bArtio API',
  },
  [ChainId.BERACHAIN_CARTIO]: {
    url: 'https://cartio.api.oogabooga.io',
    description: 'cArtio API',
  },
}

export const tokenListApi = edenTreaty<TokenListAPI>(TOKEN_LIST_API)

export const redis = new ioredis.Redis(REDIS_URL)
