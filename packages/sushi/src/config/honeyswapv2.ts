import { ChainId } from '../chain/index.js'

export const HONEYSWAP_V2_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type HoneySwapV2ChainId =
  (typeof HONEYSWAP_V2_SUPPORTED_CHAIN_IDS)[number]

export const HONEYSWAP_V2_FACTORY_ADDRESS: Record<
  HoneySwapV2ChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_CARTIO]: '0xA81F0019d442f19f66880bcf2698B4E5D5Ec249A',
  [ChainId.BERACHAIN]: '0xA4aFef880F5cE1f63c9fb48F661E27F8B4216401',
}
