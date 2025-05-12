import { ChainId } from '@oogabooga/graph'
import {} from 'viem'

export const TWAP_API_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type TwapApiSupportedChainId =
  (typeof TWAP_API_SUPPORTED_CHAIN_IDS)[number]

export const isTwapApiSupportedChainId = (
  chainId: number,
): chainId is TwapApiSupportedChainId =>
  TWAP_API_SUPPORTED_CHAIN_IDS.includes(chainId as TwapApiSupportedChainId)

export const getBrahmaRegistryId = (isProd: boolean) =>
  isProd
    ? '9b542f8c-6a81-46d5-abe0-6a13f0d29a42'
    : '83d87eef-7cf2-454d-93ac-0bde5da99022'

export const getBrahmaBaseUrl = (isProd: boolean) =>
  isProd ? 'https://api.console.fi' : 'https://dev.console.fi'
