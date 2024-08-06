import { ChainId } from 'sushi'
import type { SupportedChainId } from './types.ts'
import { getEnv } from './utils.ts'

export const PORT = getEnv<number>('PORT', 86)
export const CHAIN_ID = getEnv<SupportedChainId>('CHAIN_ID')
export const ROUTER_URL = getEnv<string>('ROUTER_URL')
export const TOKENS_URL = getEnv<string>('TOKENS_URL')
export const EXTRACTOR_URL = getEnv<string>('EXTRACTOR_URL')
export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string

export const SYNC_INTERVAL = 4 * 60 * 60 * 1000

export const SUPPORTED_CHAINS = [ChainId.BERACHAIN_BARTIO] as const

export const INDEXER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type IndexerChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

export const GRAPH_URL: Record<IndexerChainId, string> = {
  [ChainId.BERACHAIN_BARTIO]:
    'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/router-berachain-bartio/1.1/gn',
} as const

export const GRAPH_URL_OB: Record<IndexerChainId, string> = {
  [ChainId.BERACHAIN_BARTIO]:
    'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-berachain-bartio/1.0/gn',
} as const

export const defaultSyncConfig = {
  times: 8,
  backoff: (i: number) => 1000 * 2 ** i,
}
