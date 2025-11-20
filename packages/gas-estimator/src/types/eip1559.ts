import type { ChainId } from '@oogabooga/graph'
import type { FeeHistory } from 'viem'

export const txSpeeds = ['slow', 'standard', 'fast', 'rapid'] as const
export type GasTiers = (typeof txSpeeds)[number]

export interface IGasFee {
  maxFee: bigint
  maxPriorityFee: bigint
}

export type EstimateFeesOptions = {
  chainId: ChainId
  tier: GasTiers
  baseFeePerGas: bigint
  feeHistory: FeeHistory
}

export type EstimateAllFeesOptions = {
  chainId: ChainId
  tier?: GasTiers
  baseFeePerGas: bigint
  feeHistory: FeeHistory
}
