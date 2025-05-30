import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import type { LiquidityProviders } from '@oogabooga/graph'
import type { Address } from 'viem'

export type FactoryNabla = {
  liquidityProvider: LiquidityProviders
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
        publish_time: zBigInt,
      }),
    }),
  ),
})

export type PriceFeedUpdate = {
  binary: {
    data: `0x${string}`[]
    encoding: string
  }

  parsed: {
    id: string
    price: {
      price: bigint
      publish_time: bigint
    }
  }[]
}

export type AssetPrice = {
  price: bigint
  publish_time: bigint
}
