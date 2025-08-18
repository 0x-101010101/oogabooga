import { ChainId } from '../chain'

const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
  ChainId.HYPER_EVM,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]

export const isOBExecutorSupportedChainId = (
  chainId: number,
): chainId is OBExecutorChainId =>
  OB_EXECUTOR_SUPPORTED_CHAIN_IDS.includes(chainId as OBExecutorChainId)

export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x8DB25Eb64830a30254a1c016E873Df97BcEE4138',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0x07B93B6766A40Df8C96440DC55708ca997229872',
} as const
