import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0x5555555555555555555555555555555555555555' satisfies Address

const tokenSchema = z.object({
  address: zAddress,
  symbol: z.string(),
  name: z.string(),
  decimals: z.number(),
})

const tokensSchema = z.object({
  tokenIn: tokenSchema,
  tokenOut: tokenSchema,
})

const hopSwapSchema = z.object({
  tokenIn: zAddress,
  tokenOut: zAddress,
  routerIndex: z.number(),
  routerName: z.string(),
  fee: z.number(),
  amountIn: zBigInt,
  amountOut: zBigInt,
  stable: z.boolean(),
  priceImpact: z.string(),
})

const executionDetailsSchema = z.object({
  path: z.array(z.string()),
  amountIn: zBigInt,
  amountOut: zBigInt,
  minAmountOut: zBigInt,
  hopSwaps: z.array(z.array(hopSwapSchema)),
})

const executionSchema = z.object({
  to: zAddress,
  calldata: zHex,
  details: executionDetailsSchema,
})

export const liquidSwapQuoteResponseSchema = z.object({
  success: z.boolean(),
  tokens: tokensSchema,
  amountIn: z.string(),
  amountOut: z.string(),
  averagePriceImpact: z.string().regex(/^\d+(\.\d+)?%$/),
  execution: executionSchema,
})

export const LIQUID_SWAP_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type LiquidSwapSupportedChainId =
  (typeof LIQUID_SWAP_SUPPORTED_CHAIN_IDS)[number]
