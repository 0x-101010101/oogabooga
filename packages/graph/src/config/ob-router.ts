import { zeroAddress } from 'viem'
import { ChainId } from '../chain'

const OB_ROUTER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.BERACHAIN_BEPOLIA,
  ChainId.HYPER_EVM,
] as const

type OBRouterChainId = (typeof OB_ROUTER_SUPPORTED_CHAIN_IDS)[number]

export const isOBRouterSupportedChainId = (
  chainId: number,
): chainId is OBRouterChainId =>
  OB_ROUTER_SUPPORTED_CHAIN_IDS.includes(chainId as OBRouterChainId)

export const OB_ROUTER_ADDRESS: Record<OBRouterChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xADEC0cE4efdC385A44349bD0e55D4b404d5367B4',
  // TODO: add
  [ChainId.HYPER_EVM]: zeroAddress,
} as const
