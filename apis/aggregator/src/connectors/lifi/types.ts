import { ChainId } from '@oogabooga/graph/chain'

export const LIFI_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type LiFiSupportedChainId = (typeof LIFI_SUPPORTED_CHAIN_IDS)[number]
