import { ChainId } from '../chain/index.js'

export const REDSTONE_BASE_URL = 'https://api.redstone.finance'
export const REDSTONE_RETRY_INTERVAL = 10000
export const REDSTONE_ORACLE_ENDPOINT = `${REDSTONE_BASE_URL}/prices`

export const REDSTONE_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const

export type RedstoneChainId = (typeof REDSTONE_SUPPORTED_CHAIN_IDS)[number]
