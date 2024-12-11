import { ChainId } from '../chain'

const OB_EXECUTOR_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
] as const

export type OBExecutorChainId = (typeof OB_EXECUTOR_SUPPORTED_CHAIN_IDS)[number]

export const isOBExecutorSupportedChainId = (
  chainId: number,
): chainId is OBExecutorChainId =>
  OB_EXECUTOR_SUPPORTED_CHAIN_IDS.includes(chainId as OBExecutorChainId)

export const OB_EXECUTOR_ADDRESS: Record<OBExecutorChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x16AF8dFE7584C94e04c764CA004B5D5feB72fA9f',
  [ChainId.BERACHAIN_CARTIO]: '0x16AF8dFE7584C94e04c764CA004B5D5feB72fA9f',
} as const
