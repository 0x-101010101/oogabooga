import { ChainId } from 'sushi'
import type { SupportedChainId } from './types.ts'
import { getEnv } from './utils.ts'

export const PORT = getEnv<number>('PORT', 86)
export const GRAPH_URL = getEnv<string>('GRAPH_URL')
export const CHAIN_ID = getEnv<SupportedChainId>('CHAIN_ID')
export const ROUTER_URL = getEnv<string>('ROUTER_URL')
export const TOKENS_URL = getEnv<string>('TOKENS_URL')
export const EXTRACTOR_URL = getEnv<string>('EXTRACTOR_URL')
export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string

export const SYNC_INTERVAL = 4 * 60 * 60 * 1000

export const SUPPORTED_CHAINS = [ChainId.BERACHAIN_BARTIO] as const
