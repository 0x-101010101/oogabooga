import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

export const PYTH_ORACLE_ENDPOINT =
  'https://hermes.pyth.network/v2/updates/price/stream'

export const PYTH_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_CARTIO] as const

export type PythChainId = (typeof PYTH_SUPPORTED_CHAIN_IDS)[number]

export const PYTH_ORACLE_ADDRESS: Record<PythChainId, Address> = {
  [ChainId.BERACHAIN_CARTIO]: '0xCc97228ce8bA50FDE0B8Ed3607d0bE8963bB4e5D',
}
