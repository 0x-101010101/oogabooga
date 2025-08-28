import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { Address as zAddress } from 'abitype/zod'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address

export const ensoQuoteResponseSchema = z.object({
  gas: zBigInt,
  amountOut: zBigInt,
  priceImpact: z.number().nullish(),
  feeAmount: z.array(zBigInt).optional(),
  createdAt: z.number(),
  tx: z.object({
    data: zHex,
    to: zAddress,
    from: zAddress,
    value: zBigInt,
  }),
  route: z.array(
    z.object({
      tokenIn: z.array(zAddress),
      tokenOut: z.array(zAddress),
      protocol: z.string(),
      action: z.string(),
      primary: z.string().optional(),
      internalRoutes: z.array(z.string()).optional(),
      args: z.record(z.any()).optional(),
      chainId: z.number().nullish(),
      sourceChainId: z.number().optional(),
      destinationChainId: z.number().optional(),
    }),
  ),
  ensoFeeAmount: z.array(zBigInt).optional(),
})

export const ENSO_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type EnsoSupportedChainId = (typeof ENSO_SUPPORTED_CHAIN_IDS)[number]
