import { ChainId } from '../chain/index.js'

const OBRIC_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type ObricSupportedChainId = (typeof OBRIC_SUPPORTED_CHAIN_IDS)[number]

export const OBRIC_REGISTRY_ADDRESS: Record<
  ObricSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x2AF7c9d8DC31658E5F717Ed3f6D2B85dCF2352eB',
}
