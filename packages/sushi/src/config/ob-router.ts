import { ChainId } from '../chain'

export const OB_ROUTER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]
export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x0C8790c8215E83b1F14Dd14fc5b095466DDC804B',
} as const
