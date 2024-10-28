import { z } from 'zod'

export const tradeDataResultSchema = z.object({
  status: z.string(),
  primaryPrice: z.number(),
  swapPrice: z.number(),
  priceImpact: z.number(),
  amountIn: z.string(),
  assumedAmountOut: z.string(),
})
