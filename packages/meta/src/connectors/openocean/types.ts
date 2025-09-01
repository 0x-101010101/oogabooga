import { zBigInt, zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'

export const openOceanQuoteResponseSchema = z.object({
  code: z.number(),
  data: z
    .object({
      inAmount: z.string(),
      outAmount: z.string(),
      estimatedGas: z.coerce.number(),
      price_impact: z.string().nullish(),
      to: zAddress.optional(),
      data: zHex.optional(),
      value: zBigInt.optional(),
      path: z.any().optional(), // we dont care about the route details since we won't use them
    })
    .optional(),
  msg: z.string().nullish(),
})

export const OPEN_OCEAN_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type OpenOceanSupportedChainId =
  (typeof OPEN_OCEAN_SUPPORTED_CHAIN_IDS)[number]
