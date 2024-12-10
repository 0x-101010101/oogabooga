export const ChainId = {
  BERACHAIN_ARTIO: 80085,
  BERACHAIN_BARTIO: 80084,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const TESTNET_CHAIN_IDS = [
  // ChainId.BERACHAIN_ARTIO,
  // ChainId.BERACHAIN_BARTIO,
] as const
export type TestnetChainId = (typeof TESTNET_CHAIN_IDS)[number]

export const isChainId = (chainId: number): chainId is ChainId =>
  Object.values(ChainId).includes(chainId as ChainId)

export const ChainKey = {
  [ChainId.BERACHAIN_ARTIO]: 'berachain_artio',
  [ChainId.BERACHAIN_BARTIO]: 'berachain_bartio',
} as const
export type ChainKey = (typeof ChainKey)[keyof typeof ChainKey]
