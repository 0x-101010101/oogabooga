import type { INDEXER_SUPPORTED_CHAIN_IDS } from './config.ts'
import type { app } from './index.ts'

export type SupportedChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

export const allowedTimeUnits = ['day', 'week', 'month', 'year'] as const

export type TimeUnit = (typeof allowedTimeUnits)[number]

export type IndexerAPI = typeof app
