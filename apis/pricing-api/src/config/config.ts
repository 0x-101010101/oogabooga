import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import type { ChainId } from 'sushi/chain'
import { STABLES, isOBRouterSupportedChainId } from 'sushi/config'

export const MAX_TIME_WITHOUT_NETWORK_UPDATE = 120_000
export const POOL_UPDATE_INTERVAL = (_chainId: ChainId) => 1_000
export const BLOCK_PRCOCESS_INTERVAL = (_chainId: ChainId) => 3_000
export const REQUESTED_PAIRS_UPDATE_INTERVAL = (_chainId: ChainId) => 60_000

export const {
  PORT,
  NODE_ENV,
  CHAIN_ID,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL,
  EXTRACTOR_SERVER,
  PRICING_DATABASE_URL,
  WS_RPC_URL,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine(isOBRouterSupportedChainId),
  RPC_URL: z.string().url(),
  EXTRACTOR_SERVER: z.string().url(),
  PRICING_DATABASE_URL: z.string(),
  WS_RPC_URL: z.string().url(),
})

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}
