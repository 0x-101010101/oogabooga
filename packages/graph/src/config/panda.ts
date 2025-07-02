import { ChainId } from '../chain/index.js'

const PANDA_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type PandaSupportedChainId = (typeof PANDA_SUPPORTED_CHAIN_IDS)[number]

export const PANDA_FACTORY_ADDRESS: Record<
  PandaSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0xac335fe675699b0ce4c927bdaa572eb647ed9f02',
}
