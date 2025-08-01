import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'

export const AGGREGATOR_SUPPORTED_CHAIN_IDS = [
  ChainId.HYPER_EVM,
  ChainId.BERACHAIN,
] as const

export type AggregatorSupportedChainId =
  (typeof AGGREGATOR_SUPPORTED_CHAIN_IDS)[number]

export const isAggregatorSupportedChainId = (
  chainId: number,
): chainId is AggregatorSupportedChainId =>
  AGGREGATOR_SUPPORTED_CHAIN_IDS.includes(chainId as AggregatorSupportedChainId)

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CHAIN_ID,
  NODE_ENV,
  ROUTER_API_URL,
  HYPERBLOOM_API_KEY,
  TOKEN_LIST_URL,
  RPC_URL,
  LIFI_API_KEY,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine((x) => isAggregatorSupportedChainId(x)),
  ROUTER_API_URL: z.string().url(),
  HYPERBLOOM_API_KEY: z.string(),
  TOKEN_LIST_URL: z.string().url(),
  RPC_URL: z.string().url(),
  LIFI_API_KEY: z.string(),
})

export const DEFAULT_TIMEOUT = 4_000 // 4 seconds

export const IS_DEV = NODE_ENV === 'development'
