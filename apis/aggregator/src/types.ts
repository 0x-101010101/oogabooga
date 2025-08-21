import { ChainId } from '@oogabooga/graph/chain'

import type { AggregatorAPI } from './index.ts'

export const aggregatorIds = [
  'hyperBloom',
  'liquidSwap',
  'openOcean',
  'kyberSwap',
  'oogaBooga',
  'lifi',
  'bebop',
  'gluex',
  'enso',
  'eisen',
  'hyperflow',
] as const

export type AggregatorId = (typeof aggregatorIds)[number]

export const AGGREGATORS_BY_CHAIN = {
  [ChainId.HYPER_EVM]: [
    'hyperBloom',
    'openOcean',
    'liquidSwap',
    'kyberSwap',
    'oogaBooga',
    'lifi',
    'bebop',
    'gluex',
    'enso',
    'eisen',
    'hyperflow',
  ],
  [ChainId.BERACHAIN]: ['oogaBooga'],
} as const satisfies Partial<Record<ChainId, AggregatorId[]>>

export type ChainAggregators<T extends ChainId = ChainId> =
  T extends keyof typeof AGGREGATORS_BY_CHAIN
    ? (typeof AGGREGATORS_BY_CHAIN)[T][number]
    : never

export type AggApi = AggregatorAPI

// Aggregator response types
export type AggregatorResponse = {
  id: AggregatorId
  displayName: string
  logoUrl: string
}

export type AggregatorsListResponse = AggregatorResponse[]
