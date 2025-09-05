import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<
  RouterSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x8430e3574EEb85b39B053B4022CfA27f951f48c7',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0xf79d08a3E932515242e9583d6bCf57Ce4eBD1980',
} as const
