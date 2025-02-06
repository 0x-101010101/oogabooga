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
  [ChainId.BERACHAIN_BARTIO]: '0xC27DDd78FC49875Fe6F844B72bbf31DFBB099881',
  [ChainId.BERACHAIN]: '0xc8e180C0C07940994cCDD44D59ea649fF291AC7D',
}
