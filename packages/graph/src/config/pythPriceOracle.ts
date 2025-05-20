import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import {} from '../currency/token-addresses.js'

export const PYTH_BASE_URL = 'https://hermes.pyth.network'
export const PYTH_RETRY_INTERVAL = 1_000
export const PYTH_ORACLE_ENDPOINT = `${PYTH_BASE_URL}/v2/updates/price/stream`

export const PYTH_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type PythChainId = (typeof PYTH_SUPPORTED_CHAIN_IDS)[number]

export const PYTH_ORACLE_ADDRESS: Record<PythChainId, Address> = {
  [ChainId.BERACHAIN_CARTIO]: '0xCc97228ce8bA50FDE0B8Ed3607d0bE8963bB4e5D',
  [ChainId.BERACHAIN]: '0x5CA67e134c52B1d11E038A5a4eD8Ddcdb1238943',
}
