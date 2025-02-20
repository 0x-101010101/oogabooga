import type { WebAddress } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import type { BexCrocSwapPoolCode, LiquidityProviders } from '@oogabooga/graph'
import type { PoolIdx } from '@oogabooga/graph/tines'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export type EventType =
  | 'eventKnown'
  | 'eventUnknown'
  | 'eventIgnore'
  | 'eventRemoved'

export type FactoryBex = {
  beraCrocMultiSwap: Address
  crocQuery: Address
  crocSwapDex: Address
  // e.g subgraphUrl: https://api.goldsky.com/api/public/project_clq1h5ct0g4a201x18tfte5iv/subgraphs/bex-subgraph/v1/gn
  subgraphUrl: WebAddress
  provider: LiquidityProviders.Bex
}

export type PoolCacheRecord = {
  address: Address
  base: Address
  quote: Address
  poolIdx: PoolIdx
}

export const poolMetadataBodySchema = z.object({
  base: zAddress,
  quote: zAddress,
  poolIdx: z.coerce.number(),
})

export const poolMetadataResponseSchema = z.object({
  data: z.object({
    pools: z.array(poolMetadataBodySchema),
  }),
})

export type PoolMetadata = {
  base: Address
  quote: Address
  poolIdx: PoolIdx
  address: Address
}

export type PoolData = {
  baseReserve: bigint
  quoteReserve: bigint
  blockNumber: number
}

export const poolDataIndexerResponseSchema = z.object({
  data: z.object({
    baseTvl: z.number(),
    quoteTvl: z.number(),
  }),
})

export type PoolTracker = {
  poolCode: BexCrocSwapPoolCode
  latestBlock: number
}
