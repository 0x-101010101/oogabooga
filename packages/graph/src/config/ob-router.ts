import { ChainId } from '../chain'

export const isOBRouterSupportedChainId = (
  chainId: number,
): chainId is ChainId => Object.values(ChainId).includes(chainId as ChainId)

export const OB_ROUTER_ADDRESS: Record<ChainId, `0x${string}`> = {
  [ChainId.BERACHAIN]: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xADEC0cE4efdC385A44349bD0e55D4b404d5367B4',
  [ChainId.HYPER_EVM]: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
} as const
