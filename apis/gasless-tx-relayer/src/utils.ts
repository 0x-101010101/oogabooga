import type {
  GaslessRequestData,
  GaslessRequestPayload,
  PermitData,
  PermitPayload,
} from '@oogabooga/utils'
import type { PartialBy } from 'viem/chains'

export const gaslessRequestPayloadGaslessRequestDataMapper = (
  gaslessRequestPayload: GaslessRequestPayload,
): GaslessRequestData => {
  const gaslessRequestData = gaslessRequestPayload as PartialBy<
    GaslessRequestPayload,
    'nonce' | 'domain'
  >
  delete gaslessRequestData.nonce
  delete gaslessRequestData.domain

  return gaslessRequestData
}

export const permitPayloadPermitDataMapper = (
  permitPayload: PermitPayload,
): PermitData => ({
  ...permitPayload.permit,
  value: permitPayload.message.value,
  deadline: permitPayload.message.deadline,
})
