import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<
  RouterSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x8430e3574EEb85b39B053B4022CfA27f951f48c7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0x2DEeA14860D2E4385D7E151B65E9d6dc3CA4553B',
} as const
