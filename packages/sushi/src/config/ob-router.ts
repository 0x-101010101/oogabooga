import { ChainId } from '../chain'

export const OB_ROUTER_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]
export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xA954f73434D48df52040eC85b30209C53b560B6B',
} as const
