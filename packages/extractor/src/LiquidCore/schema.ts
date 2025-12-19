import { z, zAddress } from '@oogabooga/core/zod'

export const LiquidCoreTokenSchema = z.object({
  address: zAddress,
  symbol: z.string(),
  decimals: z.number(),
})

export const LiquidCoreQuoteAmountSchema = z.object({
  amountIn: z.coerce.number(),
  amountOut: z.coerce.number(),
})

export const LiquidCoreQuoteSchema = z.object({
  poolAddress: zAddress,
  protocol: z.string(),
  pair: z.string(),
  amounts: z.array(LiquidCoreQuoteAmountSchema),
})

export const LiquidCoreQuoteResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    tokenIn: LiquidCoreTokenSchema,
    tokenOut: LiquidCoreTokenSchema,
    quotes: z.array(LiquidCoreQuoteSchema),
  }),
})

export type LiquidCoreQuoteResponse = z.infer<
  typeof LiquidCoreQuoteResponseSchema
>
export type LiquidCoreQuote = z.infer<typeof LiquidCoreQuoteSchema>
export type LiquidCoreQuoteAmount = z.infer<typeof LiquidCoreQuoteAmountSchema>
