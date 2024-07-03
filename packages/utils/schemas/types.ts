import { z } from 'zod'
import type {
  gaslessRequestPayloadSchema,
  permitPayloadSchema,
  relayPayloadSchema,
} from './gasless-tx-relayer'

export type GaslessRequestPayload = z.infer<typeof gaslessRequestPayloadSchema>

export type GaslessRequestData = Omit<GaslessRequestPayload, 'nonce' | 'domain'>

export type GaslessRequestDataWithFee = GaslessRequestData & {
  networkFee: bigint
}

export type PermitPayload = z.infer<typeof permitPayloadSchema>

export type PermitData = Pick<PermitPayload['message'], 'value' | 'deadline'> &
  PermitPayload['permit']

export type RelayPayload = z.infer<typeof relayPayloadSchema>

export const isExecuteWithPermit = (
  rp: RelayPayload,
): rp is Required<RelayPayload> => !!rp.permit

export const tradeDataResultSchema = z.object({
  status: z.string(),
  primaryPrice: z.number(),
  swapPrice: z.number(),
  priceImpact: z.number(),
  amountIn: z.string(),
  assumedAmountOut: z.string(),
})
