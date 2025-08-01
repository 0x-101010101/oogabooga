import { z } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph'

export const openOceanQuoteResponseSchema = z.object({
  code: z.number(),
  data: z
    .object({
      inAmount: z.string(),
      outAmount: z.string(),
      estimatedGas: z.coerce.number(),
      price_impact: z.string(),
      to: z.string().optional(),
      data: z.string().optional(),
      path: z.any().optional(), // we dont care about the route details since we won't use them
    })
    .optional(),
  msg: z.string().optional(),
})

export const OPEN_OCEAN_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type OpenOceanSupportedChainId =
  (typeof OPEN_OCEAN_SUPPORTED_CHAIN_IDS)[number]
