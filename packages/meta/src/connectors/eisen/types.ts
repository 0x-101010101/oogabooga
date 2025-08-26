import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address

const tokenSchema = z.object({
  address: zAddress,
  chainId: z.number(),
  symbol: z.string(),
  decimals: z.number(),
  name: z.string(),
  coinKey: z.string(),
  logoURI: z.string(),
  priceUSD: z.string(),
})

const feeCostSchema = z.object({
  name: z.string(),
  description: z.string(),
  token: tokenSchema,
  amount: zBigInt,
  amountUSD: z.string(),
  percentage: z.string(),
  included: z.boolean(),
})

const gasCostSchema = z.object({
  type: z.string(),
  price: z.string(),
  estimate: z.string(),
  limit: z.string(),
  amount: zBigInt,
  amountUSD: z.string(),
  token: tokenSchema,
})

const estimateSchema = z.object({
  tool: z.string(),
  approvalAddress: zAddress,
  toAmountMin: zBigInt,
  toAmount: zBigInt,
  fromAmount: zBigInt,
  feeCosts: z.array(feeCostSchema).optional(),
  gasCosts: z.array(gasCostSchema).optional(),
  executionDuration: z.number(),
  fromAmountUSD: z.coerce.number(),
  toAmountUSD: z.coerce.number(),
})

const actionSchema = z.object({
  fromToken: tokenSchema,
  fromAmount: zBigInt,
  toToken: tokenSchema,
  fromChainId: z.number(),
  toChainId: z.number(),
  slippage: z.number().optional(),
  fromAddress: zAddress,
  toAddress: zAddress,
})

const toolDetailsSchema = z.object({
  key: z.string(),
  name: z.string(),
  logoURI: z.string(),
})

const includedStepSchema = z.object({
  id: z.string(),
  type: z.string(),
  action: actionSchema,
  estimate: z.record(z.string(), z.any()),
  tool: z.string(),
  toolDetails: toolDetailsSchema.optional(),
})

const transactionRequestSchema = z.object({
  value: zBigInt,
  to: zAddress,
  data: zHex,
  chainId: z.number(),
  gasPrice: zBigInt,
  gasLimit: zBigInt,
  from: zAddress,
})

const resultSchema = z.object({
  type: z.string(),
  id: z.string(),
  tool: z.string(),
  toolDetails: toolDetailsSchema.optional(),
  action: actionSchema,
  estimate: estimateSchema,
  includedSteps: z.array(includedStepSchema).optional(),
  integrator: z.string().optional(),
  transactionRequest: transactionRequestSchema,
})

export const eisenQuoteResponseSchema = z.object({
  result: resultSchema,
})

export type EisenQuoteResponse = z.infer<typeof eisenQuoteResponseSchema>

export const EISEN_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type EisenSupportedChainId = (typeof EISEN_SUPPORTED_CHAIN_IDS)[number]
