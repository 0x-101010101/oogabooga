import { zBigInt, zHex } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { GasAPI } from '@oogabooga/gas-api/types'
import { ChainId } from '@oogabooga/graph/chain'
import { Address as zAddress } from 'abitype/zod'

export const GAS_FETCH_TIMEOUT = 1000 // 1 second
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

export const getGasAPIClient = (url: string) => treaty<GasAPI>(url)

export type GasAPIClient = ReturnType<typeof getGasAPIClient>
