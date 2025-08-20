import { zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address

// Schema for individual swap within a split
const swapSchema = z.object({
  tokenIn: zAddress,
  tokenOut: zAddress,
  amountIn: z.string(),
  amountOut: z.string(),
  pool: zAddress,
  exchange: z.string(),
  type: z.string(),
})

// Schema for split containing multiple swaps
const splitSchema = z.object({
  amountIn: z.string(),
  amountOut: z.string(),
  swaps: z.array(swapSchema),
})

// Schema for quote information
const quoteSchema = z.object({
  tokenIn: zAddress,
  tokenOut: zAddress,
  amountIn: z.string(),
  amountInUsd: z.number(),
  amountOut: z.string(),
  amountOutUsd: z.number(),
  minAmountOut: z.string(),
  totalGas: z.number(),
  totalGasUsd: z.number(),
  gasPrice: z.string(),
  splits: z.array(splitSchema),
})

// Schema for transaction data
const txSchema = z.object({
  router: zAddress,
  data: zHex,
})

// Main response schema for Hyperflow API
export const hyperflowQuoteResponseSchema = z.object({
  quote: quoteSchema,
  tx: txSchema,
})

export type HyperflowQuoteResponse = z.infer<
  typeof hyperflowQuoteResponseSchema
>

export type HyperflowQueryParams = {
  slippage: string
  tokenIn: string
  tokenOut: string
  amountIn: string
  receiver: string
}
