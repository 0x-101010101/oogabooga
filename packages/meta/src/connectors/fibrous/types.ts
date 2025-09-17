import { zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

// Token schema for Fibrous API
const fibrousTokenSchema = z.object({
  name: z.string(),
  address: zAddress,
  decimals: z.number(),
  price: z.string(),
})

// Swap schema for route details
const fibrousSwapSchema = z.object({
  protocol: z.number(),
  poolName: z.string(),
  poolAddress: zAddress,
  fromTokenAddress: zAddress,
  toTokenAddress: zAddress,
  percent: z.string(),
  extraData: z
    .object({
      fee: z.number().optional(),
      tickSpacing: z.number().optional(),
    })
    .nullable(),
})

// Route group schema
const fibrousRouteGroupSchema = z.object({
  percent: z.string(),
  swaps: z.array(z.array(fibrousSwapSchema)),
})

// Main route response schema
export const fibrousQuoteResponseSchema = z.object({
  success: z.boolean(),
  routeSwapType: z.number(),
  inputToken: fibrousTokenSchema,
  inputAmount: z.string(),
  outputToken: fibrousTokenSchema,
  outputAmount: z.string(),
  time: z.number(),
  estimatedGasUsed: z.string(),
  estimatedGasUsedInUsd: z.number(),
  route: z.array(fibrousRouteGroupSchema),
  bestQuotesByProtocols: z.array(z.unknown()),
  initial: z.boolean(),
})

// Calldata route schema
const fibrousCalldataRouteSchema = z.object({
  token_in: zAddress,
  token_out: zAddress,
  amount_in: z.string(),
  amount_out: z.string(),
  min_received: z.string(),
  destination: zAddress,
  swap_type: z.number(),
})

// Swap parameters schema
const fibrousSwapParameterSchema = z.object({
  token_in: zAddress,
  token_out: zAddress,
  rate: z.string(),
  protocol_id: z.string(),
  pool_address: zAddress,
  swap_type: z.number(),
  extra_data: zHex,
})

// Calldata response schema
export const fibrousCalldataResponseSchema = z.object({
  route: fibrousQuoteResponseSchema,
  calldata: z.object({
    route: fibrousCalldataRouteSchema,
    swap_parameters: z.array(fibrousSwapParameterSchema),
  }),
})

export const FIBROUS_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type FibrousSupportedChainId =
  (typeof FIBROUS_SUPPORTED_CHAIN_IDS)[number]

export const FIBROUS_ROUTER: Record<FibrousSupportedChainId, Address> = {
  [ChainId.HYPER_EVM]:
    '0x274602a953847d807231d2370072F5f4E4594B44' satisfies Address,
}
