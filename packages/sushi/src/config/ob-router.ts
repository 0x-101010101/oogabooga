import { ChainId } from '../chain'

export const OB_ROUTER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]
export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xF6eDCa3C79b4A3DFA82418e278a81604083b999D',
} as const
