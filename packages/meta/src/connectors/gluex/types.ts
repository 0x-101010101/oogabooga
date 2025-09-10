import { zBigInt, zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS = {
  [ChainId.BERACHAIN]: '0x2222222222222222222222222222222222222222',
  [ChainId.HYPER_EVM]: '0x6969696969696969696969696969696969696969',
} satisfies Record<GlueXSupportedChainId, Address>

export const gluexQuoteResponseSchema = z.object({
  statusCode: z.number(),
  result: z
    .object({
      inputToken: z.string(),
      outputToken: z.string(),
      feeToken: z.string(),
      inputSender: z.string(),
      outputReceiver: z.string(),
      inputAmount: zBigInt,
      outputAmount: zBigInt,
      partnerFee: zBigInt,
      routingFee: zBigInt,
      effectiveInputAmount: zBigInt,
      effectiveOutputAmount: zBigInt,
      minOutputAmount: zBigInt,
      isNativeTokenInput: z.boolean(),
      value: zBigInt,
      router: zAddress,
      calldata: zHex,
      revert: z.boolean(),
      computationUnits: z.number(),
      lowBalance: z.boolean(),
      blockNumber: z.number(),
      simulation: z.string().optional(),
    })
    .optional(),
  error: z.string().optional(),
})

export type GlueXQueryParams = {
  chainID: string
  inputToken: string
  outputToken: string
  inputAmount: string
  orderType: string
  userAddress: string
  outputReceiver: string
  uniquePID: string
}

export const GLUEX_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const
export type GlueXSupportedChainId = (typeof GLUEX_SUPPORTED_CHAIN_IDS)[number]
