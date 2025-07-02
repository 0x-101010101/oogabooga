import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import {} from '../currency/token-addresses.js'

export const PYTH_BASE_URL = 'https://hermes.pyth.network'
export const PYTH_RETRY_INTERVAL = 500
export const PYTH_ORACLE_ENDPOINT = `${PYTH_BASE_URL}/v2/updates/price/latest`

export const PYTH_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type PythChainId = (typeof PYTH_SUPPORTED_CHAIN_IDS)[number]

export const PYTH_ORACLE_ADDRESS: Record<PythChainId, Address> = {
  [ChainId.BERACHAIN]: '0x5CA67e134c52B1d11E038A5a4eD8Ddcdb1238943',
}
