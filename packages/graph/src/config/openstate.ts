import { ChainId } from '../chain/index.js'

const OPENSTATE_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type OpenStateSupportedChainId =
  (typeof OPENSTATE_SUPPORTED_CHAIN_IDS)[number]

export const OPENSTATE_PSM_ADDRESS: Record<
  OpenStateSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0xe5CAB105E2dC57bf0c27670D1aED543Dd526B68b',
}
