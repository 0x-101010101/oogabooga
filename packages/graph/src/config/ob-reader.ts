import type { Address } from 'viem'
import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_READER_ADDRESS: Record<RouterSupportedChainId, Address> = {
  [ChainId.BERACHAIN]: '0x2864832d0a6c2C0a5eF512cb3FE3e8c76A73633D',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe', // this is the ob executor address
  [ChainId.HYPER_EVM]: '0x14221B8cD1322baA7780e51673212CD5B04629D1', // 0xC857f0a72Ef35300D8A5E9F1366de025B9CBe53e
  [ChainId.BOTANIX]: '0x2864832d0a6c2C0a5eF512cb3FE3e8c76A73633D',
  [ChainId.MONAD]: '0x2864832d0a6c2C0a5eF512cb3FE3e8c76A73633D',
} as const
