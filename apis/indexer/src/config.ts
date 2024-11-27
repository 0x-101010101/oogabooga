import { getBaseConfig } from '@oogabooga/config-manager'
import type { NodeEnv } from '@oogabooga/config-manager/types'
import { getEnvOrThrow } from '@oogabooga/core'
import { ChainId } from 'sushi'
import type { SupportedChainId } from './types'
import { getEnv } from './utils'

export const PORT = getEnv<number>('PORT', 86)
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId
export const RPC_URL = getEnv<string>('RPC_URL')
export const ROUTER_URL = getEnv<string>('ROUTER_URL')
export const TOKENS_URL = getEnv<string>('TOKENS_URL')
export const EXTRACTOR_URL = getEnv<string>('EXTRACTOR_URL')
export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const DATABASE_URL = getEnv<string>('DATABASE_URL')
export const ANALYTICS_DATABASE_URL = getEnv<string>('ANALYTICS_DATABASE_URL')
export const PONDER_DATABASE_URL = getEnvOrThrow<string>('PONDER_DATABASE_URL')
export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')

export const STATS_CACHE_INTERVALS = 60 * 60

export const INDEXER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type IndexerChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

export const config = getBaseConfig(CHAIN_ID, NODE_ENV)

export const defaultSyncConfig = {
  times: 8,
  backoff: (i: number) => 1000 * 2 ** i,
}

export const VOLUME_ANALYTICS_START_TIME = 1723852800 // 17th August 2024
