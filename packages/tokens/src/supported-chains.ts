import { EXTRACTOR_SUPPORTED_CHAIN_IDS } from '@oogabooga/graph/config'

export const TOKEN_LIST_SUPPORTED_CHAIN_IDS = EXTRACTOR_SUPPORTED_CHAIN_IDS

export type TokenListSupportedChain =
  (typeof TOKEN_LIST_SUPPORTED_CHAIN_IDS)[number]
