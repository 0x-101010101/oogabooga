import type { Address } from 'viem'
import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<RouterSupportedChainId, Address> = {
  [ChainId.BERACHAIN]: '0x27F66bA3fDa600239F48526Bb26A1F8D5700ccf7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0x474BbbE5108930472e7D4b9F6A2ce5f81FeF6456',
  [ChainId.BOTANIX]: '0x79939369fCa83aCE7f5da6926DC13757Cd0DFeD1',
  [ChainId.MONAD]: '0xFd03532CeB5C06Bf5846De305E22d3fA02B1357F',
} as const
