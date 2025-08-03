import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'

export const hyperBloomQuoteResponseSchema = z.object({
  guaranteedPrice: z.string().optional(),
  to: zAddress.optional(),
  data: zHex.optional(),
  price: z.string(),
  estimatedPriceImpact: z.string(),
  value: zBigInt,
  gas: z.string(),
  gasPrice: z.string(),
  buyAmount: z.string(),
  sellAmount: z.string(),
  sources: z.any(),
})

export type HyperBloomQueryParams = {
  sellToken: string
  buyToken: string
  sellAmount: string
  slippagePercentage: string
  takerAddress?: string
}
