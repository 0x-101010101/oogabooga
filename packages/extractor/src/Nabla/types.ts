import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import type { ChainLiquidityProviders } from '@oogabooga/graph'
import type { NablaSupportedChainIds } from '@oogabooga/graph/config'
import type { Address } from 'viem'

export type FactoryNabla = {
  portal: Address
  pricesPollingInterval: number
  liquidityProvider: ChainLiquidityProviders<NablaSupportedChainIds>
  swapGasCost: number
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
