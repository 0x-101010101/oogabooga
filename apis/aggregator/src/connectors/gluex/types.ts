import { zBigInt, zHex } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'

export const NATIVE_TOKEN_ADDRESS = '0x2222222222222222222222222222222222222222'

export const gluexQuoteResponseSchema = z.object({
  statusCode: z.number(),
  result: z.object({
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
  }),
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
