import { ChainId } from '../chain'
import type { RouterSupportedChainId } from './router-supported-chains'

export const OB_EXECUTOR_ADDRESS: Record<
  RouterSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0x12622Dae56eC7A25F6cfeB96DB88651c5BF7861d',
  [ChainId.BERACHAIN_BEPOLIA]: '0xC608a56d8B7766E85AC7F4626AEA7c0288D03fAe',
  [ChainId.HYPER_EVM]: '0x65d1eA56196B9451AE11813E44AC5b2367f93eaD',
  [ChainId.BOTANIX]: '0x79939369fCa83aCE7f5da6926DC13757Cd0DFeD1',
} as const
