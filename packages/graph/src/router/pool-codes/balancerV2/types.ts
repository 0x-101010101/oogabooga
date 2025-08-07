import { ChainId } from '../../../chain'

export const BalancerV2SupportedChainIds = [ChainId.BERACHAIN] as const

export type BalancerV2SupportedChainIds =
  (typeof BalancerV2SupportedChainIds)[number]
