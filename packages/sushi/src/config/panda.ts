import { ChainId } from '../chain/index.js'

const PANDA_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN,
] as const

export type PandaSupportedChainId = (typeof PANDA_SUPPORTED_CHAIN_IDS)[number]

export const PANDA_FACTORY_ADDRESS: Record<
  PandaSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0x0920A64a6ae84E783AD8108883b6b0938A2de1E6',
  [ChainId.BERACHAIN]: '0xc8e180C0C07940994cCDD44D59ea649fF291AC7D',
}
