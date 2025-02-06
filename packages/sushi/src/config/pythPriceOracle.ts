import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import { BYUSD_ADDRESS, USDC_ADDRESS } from '../currency/token-addresses.js'

export const PYTH_RETRY_INTERVAL = 5_000
export const PYTH_ORACLE_ENDPOINT =
  'https://hermes.pyth.network/v2/updates/price/stream'

export const PYTH_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type PythChainId = (typeof PYTH_SUPPORTED_CHAIN_IDS)[number]

export const PYTH_ORACLE_ADDRESS: Record<PythChainId, Address> = {
  [ChainId.BERACHAIN_CARTIO]: '0xCc97228ce8bA50FDE0B8Ed3607d0bE8963bB4e5D',
  [ChainId.BERACHAIN]: '0x5CA67e134c52B1d11E038A5a4eD8Ddcdb1238943',
}

export const PYTH_PRICE_FEEDS: { [chain: number]: Record<string, string> } = {
  [ChainId.BERACHAIN]: {
    [BYUSD_ADDRESS[80094]]:
      '0xc1da1b73d7f01e7ddd54b3766cf7fcd644395ad14f70aa706ec5384c59e76692',
    [USDC_ADDRESS[80094]]:
      '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
  },
}
