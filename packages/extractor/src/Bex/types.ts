import { WebAddress } from '@oogabooga/utils'
import { Address as zAddress } from 'abitype/zod'
import * as _ from 'radash'
import { LiquidityProviders } from 'sushi'
import { Address } from 'viem'
import z from 'zod'

export type FactoryBex = {
  beraCrocMultiSwap: Address
  crocQuery: Address
  crocSwapDex: Address
  // e.g https://bartio-bex-indexer.berachain-devnet.com/gcgo/pool_stats
  indexerUrl: WebAddress
  // e.g subgraphUrl: https://api.goldsky.com/api/public/project_clq1h5ct0g4a201x18tfte5iv/subgraphs/bex-subgraph/v1/gn
  subgraphUrl: WebAddress
  provider: LiquidityProviders.Bex
}

export type PoolCacheRecord = {
  address: Address
  base: Address
  quote: Address
  poolIdx: number
}

export const poolMetadataBodySchema = z.object({
  base: zAddress,
  quote: zAddress,
  poolIdx: z.number({ coerce: true }),
})
export type PoolMetadataBody = z.infer<typeof poolMetadataBodySchema>

export const poolMetadataResponseSchema = z.object({
  data: z.object({
    pools: z.array(poolMetadataBodySchema),
  }),
})

export type PoolMetadata = PoolMetadataBody & {
  address: Address
}

export type PoolData = {
  baseReserve: bigint
  quoteReserve: bigint
  feeRate: number
}

export const poolDataIndexerResponseSchema = z.object({
  data: z.object({
    baseTvl: z.number(),
    quoteTvl: z.number(),
    feeRate: z.number(),
  }),
})
