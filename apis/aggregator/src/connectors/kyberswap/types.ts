import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address

const routeSummarySchema = z.object({
  tokenIn: zAddress,
  amountIn: zBigInt,
  amountInUsd: z.string(),
  tokenOut: zAddress,
  amountOut: zBigInt,
  amountOutUsd: z.string(),
  gas: z.string(),
  value: zBigInt.optional(),
  gasPrice: z.string(),
  gasUsd: z.string(),
  l1FeeUsd: z.string(),
  extraFee: z.object({
    feeAmount: z.string(),
    chargeFeeBy: z.string(),
    isInBps: z.boolean(),
    feeReceiver: z.string().optional(),
  }),
  route: z.array(z.array(z.any())), // we dont care about the route details since we won't use them
  routeID: z.string(),
  checksum: z.string(),
  timestamp: z.number(),
})

export const kyberSwapRoutesResponseSchema = z.object({
  code: z.number(),
  message: z.string(),
  data: z.object({
    routeSummary: routeSummarySchema,
    routerAddress: zAddress,
  }),
  requestId: z.string(),
})

export const kyberSwapBuildResponseSchema = z.object({
  code: z.number(),
  message: z.string(),
  data: z.object({
    amountIn: zBigInt,
    amountInUsd: z.string(),
    amountOut: zBigInt,
    amountOutUsd: z.string(),
    gas: z.string(),
    value: zBigInt.optional(),
    gasUsd: z.string(),
    additionalCostUsd: z.string(),
    additionalCostMessage: z.string(),
    outputChange: z.object({
      amount: z.string(),
      percent: z.number(),
      level: z.number(),
    }),
    data: zHex,
    routerAddress: zAddress,
    transactionValue: zBigInt,
  }),
  requestId: z.string(),
})

export const KYBER_SWAP_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type KyberSwapSupportedChainId =
  (typeof KYBER_SWAP_SUPPORTED_CHAIN_IDS)[number]

export type KyberSwapRoutesResponse = z.infer<
  typeof kyberSwapRoutesResponseSchema
>
export type KyberSwapBuildResponse = z.infer<
  typeof kyberSwapBuildResponseSchema
>
