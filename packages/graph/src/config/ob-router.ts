import { ChainId } from '../chain'

export const isOBRouterSupportedChainId = (
  chainId: number,
): chainId is ChainId => Object.values(ChainId).includes(chainId as ChainId)

export const OB_ROUTER_ADDRESS: Record<ChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xADEC0cE4efdC385A44349bD0e55D4b404d5367B4',
  [ChainId.HYPER_EVM]: '0xCDF52a14ec73C1C0358d43513Fa39c5cF4E1Ae1C',
} as const
