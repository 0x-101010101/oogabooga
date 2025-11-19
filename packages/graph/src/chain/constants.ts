export const ChainId = {
  BERACHAIN: 80094,
  BERACHAIN_BEPOLIA: 80069,
  HYPER_EVM: 999,
  BOTANIX: 3637,
  MONAD: 143,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const isSupportedChainId = (chainId: number): chainId is ChainId => {
  return Object.values(ChainId).includes(chainId as ChainId)
}

export const TESTNET_CHAIN_IDS = [ChainId.BERACHAIN_BEPOLIA] as const
export type TestnetChainId = (typeof TESTNET_CHAIN_IDS)[number]

export const isChainId = (chainId: number): chainId is ChainId =>
  Object.values(ChainId).includes(chainId as ChainId)
