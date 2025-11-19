import type { Address } from 'viem'
import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_ROUTER_ADDRESS: Record<RouterSupportedChainId, Address> = {
  [ChainId.BERACHAIN]: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xADEC0cE4efdC385A44349bD0e55D4b404d5367B4',
  [ChainId.HYPER_EVM]: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
  [ChainId.BOTANIX]: '0x417fBC387fa853AEd674d62Ca1b21E3cE54C0F85',
  [ChainId.MONAD]: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
} as const
