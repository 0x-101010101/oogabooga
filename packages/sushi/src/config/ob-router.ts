import { ChainId } from '../chain'

export const OB_ROUTER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]
export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xb69a7b90B716D6dC264D4023D707AC1060B71f17',
} as const
