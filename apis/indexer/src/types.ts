import type { INDEXER_SUPPORTED_CHAIN_IDS } from './config.ts'
import type { App } from './index.ts'

export type SupportedChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

export const timeUnit = ['day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]

export type IndexerAPI = App
