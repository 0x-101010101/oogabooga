import { zeroAddress } from 'viem'
import { ChainId } from '../chain/index.js'

export const HONEYSWAP_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
] as const

export type HoneySwapChainId = (typeof HONEYSWAP_SUPPORTED_CHAIN_IDS)[number]

export const HONEYSWAP_FACTORY_ADDRESS: Record<
  HoneySwapChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0xAd1782b2a7020631249031618fB1Bd09CD926b31',
  [ChainId.BERACHAIN_CARTIO]: zeroAddress,
}

export const HONEYSWAP_V2_FACTORY_ADDRESS: Record<
  HoneySwapChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: zeroAddress,
  [ChainId.BERACHAIN_CARTIO]: '0xA81F0019d442f19f66880bcf2698B4E5D5Ec249A',
}
