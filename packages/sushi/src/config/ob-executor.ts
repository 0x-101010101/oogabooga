import { zeroAddress } from 'viem'
import { ChainId } from '../chain'

const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]

export const isOBExecutorSupportedChainId = (
  chainId: number,
): chainId is OBExecutorChainId =>
  OB_EXECUTOR_SUPPORTED_CHAIN_IDS.includes(chainId as OBExecutorChainId)

export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x92bfc41b2980131386629e67253387cdc5754c04',
  [ChainId.BERACHAIN_CARTIO]: '0x588082E8f000074d9d29516D0A058560b12d6b86',
  // TODO: add address when available
  [ChainId.BERACHAIN]: zeroAddress,
} as const
