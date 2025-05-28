import { ChainId } from '../chain/index.js'

export const HONEYSWAP_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type HoneySwapChainId = (typeof HONEYSWAP_SUPPORTED_CHAIN_IDS)[number]

export const HONEYSWAP_FACTORY_ADDRESS: Record<
  HoneySwapChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0xAd1782b2a7020631249031618fB1Bd09CD926b31',
}
