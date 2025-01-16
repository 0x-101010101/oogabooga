import type { z } from '@oogabooga/core/zod'
import type { INDEXER_SUPPORTED_CHAIN_IDS } from './config.ts'
import type { App } from './index.ts'

export type SupportedChainId = z.infer<typeof INDEXER_SUPPORTED_CHAIN_IDS>

export const timeUnit = ['day', 'week', 'month', 'year'] as const
export type TimeUnit = (typeof timeUnit)[number]

export type IndexerAPI = App
