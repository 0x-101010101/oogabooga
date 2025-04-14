import { ChainId } from '@oogabooga/graph/chain'

export const TOKEN_LIST_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
] as const

export type TokenListSupportedChain =
  (typeof TOKEN_LIST_SUPPORTED_CHAIN_IDS)[number]
