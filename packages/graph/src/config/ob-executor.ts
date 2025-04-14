import { ChainId } from '../chain'

const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]

export const isOBExecutorSupportedChainId = (
  chainId: number,
): chainId is OBExecutorChainId =>
  OB_EXECUTOR_SUPPORTED_CHAIN_IDS.includes(chainId as OBExecutorChainId)

export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x92bfc41b2980131386629e67253387cdc5754c04',
  [ChainId.BERACHAIN_CARTIO]: '0x588082E8f000074d9d29516D0A058560b12d6b86',
  [ChainId.BERACHAIN]: '0x2242B1c1B429c799D5584dC4B59732fb6B1A6BE6',
  [ChainId.BERACHAIN_BEPOLIA]: '0x54a9AF867776aa2C5385409090FbCeaD5E6C71Cc',
} as const
