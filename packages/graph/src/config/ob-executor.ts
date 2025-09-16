import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<
  RouterSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x5d6e64ea5Ea5342693ec45c1d94b45261779B519',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0x65d1eA56196B9451AE11813E44AC5b2367f93eaD',
} as const
