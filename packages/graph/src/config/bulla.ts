import { ChainId } from '../chain/index.js'

const BULLA_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type BullaSupportedChainId = (typeof BULLA_SUPPORTED_CHAIN_IDS)[number]

export const BULLA_FACTORY_ADDRESS: Record<
  BullaSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x79164EA9C1AA75d19DDFc71eBEAEA8092D1e71CE',
}
