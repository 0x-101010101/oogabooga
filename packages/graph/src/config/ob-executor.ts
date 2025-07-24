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
  [ChainId.BERACHAIN]: '0x2E7c8B27809dDaf8dED3d4234e5f8cD855DdC424',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0xBe4825b509177a2e7DA6D35A1Ab02feC317a5c4a',
} as const
