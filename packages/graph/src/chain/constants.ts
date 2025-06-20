export const ChainId = {
  BERACHAIN_BARTIO: 80084,
  BERACHAIN_CARTIO: 80000,
  BERACHAIN: 80094,
  BERACHAIN_BEPOLIA: 80069,
  HYPER_EVM: 999,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const isSupportedChainId = (chainId: number): chainId is ChainId => {
  return Object.values(ChainId).includes(chainId as ChainId)
}

export const TESTNET_CHAIN_IDS = [ChainId.BERACHAIN_BEPOLIA] as const
export type TestnetChainId = (typeof TESTNET_CHAIN_IDS)[number]

export const isChainId = (chainId: number): chainId is ChainId =>
  Object.values(ChainId).includes(chainId as ChainId)
