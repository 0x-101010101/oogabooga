import { ChainId } from '../chain/index.js'

const WASABEE_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type WasabeeChainId = (typeof WASABEE_SUPPORTED_CHAIN_IDS)[number]

export const WASABEE_FACTORY_ADDRESS: Record<WasabeeChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0x7d53327D78EFD0b463bd8d7dc938C52402323b95',
}
