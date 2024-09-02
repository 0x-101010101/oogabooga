import { ChainId } from '../chain'

export const OB_ROUTER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]
export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xFCc7bc3327250ca7e27a3b51ff1c38e2C2470AC7',
} as const
