import { getEnv, getEnvOrThrow } from '@oogabooga/core'
import { ChainId } from 'sushi'
import type { SupportedChainId } from './types'

export const PORT = getEnv<number>('PORT', 86)
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId
export const ROUTER_URL = getEnvOrThrow<string>('ROUTER_URL')
export const TOKENS_URL = getEnvOrThrow<string>('TOKENS_URL')
export const EXTRACTOR_URL = getEnvOrThrow<string>('EXTRACTOR_URL')
export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string
export const DATABASE_URL = getEnvOrThrow<string>('DATABASE_URL')
export const PONDER_DATABASE_URL = getEnvOrThrow<string>('PONDER_DATABASE_URL')

export const STATS_CACHE_INTERVALS = 60 * 60

export const INDEXER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
] as const

export const VOLUME_ANALYTICS_START_TIME = 1723852800 // 17th August 2024
