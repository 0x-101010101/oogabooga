import type { INDEXER_SUPPORTED_CHAIN_IDS } from './config.ts'
import type { App } from './index.ts'

export type SupportedChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

export enum TimeUnit {
  Day = 'day',
  Week = 'week',
  Month = 'month',
  Year = 'year',
}

export type IndexerAPI = App
