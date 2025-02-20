import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { type ChainId, isSupportedChainId } from '@oogabooga/graph/chain'
import { STABLES } from '@oogabooga/graph/config'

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
  EXTRACTOR_SERVER,
  PRICING_DATABASE_URL,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine(isSupportedChainId),
  EXTRACTOR_SERVER: z.string(),
  PRICING_DATABASE_URL: z.string(),
})

if (!Array.isArray(STABLES[CHAIN_ID]) || !STABLES[CHAIN_ID].length) {
  throw new Error(`ChainId ${CHAIN_ID} has no stables configured`)
}
