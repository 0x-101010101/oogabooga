import { ChainId } from '../chain'

export const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]
export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xDa547d8ce09e23E9e8053dd187B58841B5fB8D5d',
} as const
