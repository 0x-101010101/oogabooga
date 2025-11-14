import { zBigInt, zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS = {
  [ChainId.HYPER_EVM]:
    '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address,
} as const

const routeItemSchema = z.object({
  tokenIn: zAddress.optional(),
  tokenOut: zAddress.optional(),
  type: z.string(),
  direction: z.string().optional(),
  amountIn: zBigInt.optional(),
  amountOut: zBigInt.optional(),
  pool: zAddress.optional(),
})

const swapSchema = z.object({
  amountIn: zBigInt.optional(),
  amountOut: zBigInt.optional(),
  route: z.array(routeItemSchema),
  hops: z.number().optional(),
  gasUnits: z.number().optional(),
})

export const nordsternQuoteResponseSchema = z.object({
  src: zAddress,
  dst: zAddress,
  fromAmount: zBigInt,
  toAmount: zBigInt,
  swaps: z.array(swapSchema),
  gasEstimate: zBigInt.optional(),
  tx: z.object({
    data: zHex,
    from: zAddress,
    to: zAddress,
    value: zBigInt,
  }),
})

export const NORDSTERN_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type NordsternSupportedChainId =
  (typeof NORDSTERN_SUPPORTED_CHAIN_IDS)[number]

export type NordsternQuoteResponse = z.infer<
  typeof nordsternQuoteResponseSchema
>
