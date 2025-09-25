import { zBigInt, zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'

export const BrownFiV2TokenSchema = z.object({
  address: zAddress,
  chainId: z.number(),
  decimals: z.number(),
  name: z.string(),
  price: z.number(),
  priceFeedId: z.string(),
  symbol: z.string(),
  totalSupply: z.number(),
})

export const BrownFiV2PoolSchema = z.array(
  z.object({
    chainId: z.number(),
    address: zAddress,
    fee: z.number(),
    totalSupply: z.number(),
    reserve0: z.number(), // need to be scaled by token decimals
    reserve1: z.number(), // need to be scaled by token decimals
    tvl: z.number(),
    apr: z.number(),
    volumeDay: z.number(),
    volume7Day: z.number(),
    updatedAt: z.string(),
    token0: BrownFiV2TokenSchema,
    token1: BrownFiV2TokenSchema,
    price0: zBigInt,
    price1: zBigInt,
    updateData: zHex,
    timestamp: z.number(),
  }),
)

export type BrownFiV2Token = z.infer<typeof BrownFiV2TokenSchema>
export type BrownFiV2Pool = z.infer<typeof BrownFiV2PoolSchema>
