import { ChainId } from '../chain'

const OB_ROUTER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]

export const isOBRouterSupportedChainId = (
  chainId: number,
): chainId is OBRouterChainId =>
  OB_ROUTER_SUPPORTED_CHAIN_IDS.includes(chainId as OBRouterChainId)

export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0xF6eDCa3C79b4A3DFA82418e278a81604083b999D',
  [ChainId.BERACHAIN_CARTIO]: '0xA2045789769A8fb42Fb0DCD81e6e0a3fE316143A',
  [ChainId.BERACHAIN]: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
} as const
