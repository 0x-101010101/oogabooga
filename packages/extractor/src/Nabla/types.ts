import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

export const NablaSupportedChainIds = [ChainId.BERACHAIN] as const

export type NablaSupportedChainIds = (typeof NablaSupportedChainIds)[number]

export type FactoryNabla = {
  portal: Address
  pythOracleEndpoint: string
  pythPollingInterval: number
}

export const PriceFeedUpdateSchema = z.object({
  binary: z.object({
    data: z.array(zHex),
    encoding: z.string(),
  }),
  parsed: z.array(
    z.object({
      id: z.string(),
      price: z.object({
        price: zBigInt,
        publish_time: z.number(),
      }),
    }),
  ),
})

export type AssetPrice = {
  price: bigint
  publish_time: number
}
