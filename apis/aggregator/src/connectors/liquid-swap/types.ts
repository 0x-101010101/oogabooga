import { z } from '@oogabooga/core/zod'

const tokenSchema = z.object({
  address: z.string(),
  symbol: z.string(),
  name: z.string(),
  decimals: z.number(),
})

const tokensSchema = z.object({
  tokenIn: tokenSchema,
  tokenOut: tokenSchema,
})

const hopSwapSchema = z.object({
  tokenIn: z.string(),
  tokenOut: z.string(),
  routerIndex: z.number(),
  routerName: z.string(),
  fee: z.number(),
  amountIn: z.coerce.bigint(),
  amountOut: z.coerce.bigint(),
  stable: z.boolean(),
  priceImpact: z.string(),
})

const executionDetailsSchema = z.object({
  path: z.array(z.string()),
  amountIn: z.coerce.bigint(),
  amountOut: z.coerce.bigint(),
  minAmountOut: z.coerce.bigint(),
  hopSwaps: z.array(z.array(hopSwapSchema)),
})

const executionSchema = z.object({
  to: z.string(),
  calldata: z.string(),
  details: executionDetailsSchema,
})

export const liquidSwapQuoteResponseSchema = z.object({
  success: z.boolean(),
  tokens: tokensSchema,
  amountIn: z.string(),
  amountOut: z.string(),
  averagePriceImpact: z.string(),
  execution: executionSchema,
})
