import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'

const routeSummarySchema = z.object({
  tokenIn: z.string(),
  amountIn: z.string(),
  amountInUsd: z.string(),
  tokenOut: z.string(),
  amountOut: z.string(),
  amountOutUsd: z.string(),
  gas: z.string(),
  gasPrice: z.string(),
  gasUsd: z.string(),
  l1FeeUsd: z.string(),
  extraFee: z.object({
    feeAmount: z.string(),
    chargeFeeBy: z.string(),
    isInBps: z.boolean(),
    feeReceiver: z.string(),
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
    routerAddress: z.string(),
  }),
  requestId: z.string(),
})

export const kyberSwapBuildResponseSchema = z.object({
  code: z.number(),
  message: z.string(),
  data: z.object({
    amountIn: z.string(),
    amountInUsd: z.string(),
    amountOut: z.string(),
    amountOutUsd: z.string(),
    gas: z.string(),
    gasUsd: z.string(),
    additionalCostUsd: z.string(),
    additionalCostMessage: z.string(),
    outputChange: z.object({
      amount: z.string(),
      percent: z.number(),
      level: z.number(),
    }),
    data: z.string(),
    routerAddress: z.string(),
    transactionValue: z.string(),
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
