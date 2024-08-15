import { ChainId } from '../chain'

export const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]
export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x019Dbbceedbc636dbf36f82cb8e61708CD093158',
} as const
