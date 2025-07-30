import { z } from '@oogabooga/core/zod'

export const hyperBloomQuoteResponseSchema = z.object({
  guaranteedPrice: z.string().optional(),
  to: z.string().optional(),
  data: z.string().optional(),
  price: z.string(),
  estimatedPriceImpact: z.string(),
  value: z.string(),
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
