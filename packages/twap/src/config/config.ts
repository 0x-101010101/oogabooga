import { ChainId } from '@oogabooga/graph'
import {} from 'viem'

export const BRAHMA_BASE_URL = 'https://dev.console.fi/v1/vendor'

export const TWAP_API_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type TwapApiSupportedChainId =
  (typeof TWAP_API_SUPPORTED_CHAIN_IDS)[number]

export const isTwapApiSupportedChainId = (
  chainId: number,
): chainId is TwapApiSupportedChainId =>
  TWAP_API_SUPPORTED_CHAIN_IDS.includes(chainId as TwapApiSupportedChainId)
