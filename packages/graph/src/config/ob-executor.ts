import type { Address } from 'viem'
import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<RouterSupportedChainId, Address> = {
  [ChainId.BERACHAIN]: '0x12622Dae56eC7A25F6cfeB96DB88651c5BF7861d',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0xD0619f184Bc735f4d07fa36322e69ff15E8bfBb2',
  [ChainId.BOTANIX]: '0x79939369fCa83aCE7f5da6926DC13757Cd0DFeD1',
  [ChainId.MONAD]: '0x3074673B96C8A46674523737A5782c3ff76c40A0',
} as const
