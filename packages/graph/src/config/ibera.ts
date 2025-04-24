import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import { IBERA_ADDRESS } from '../currency/token-addresses.js'

const IBERA_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type IBeraSupportedChainId = (typeof IBERA_SUPPORTED_CHAIN_IDS)[number]

export const IBERA_CONVERT_ADDRESS: Record<IBeraSupportedChainId, Address> = {
  [ChainId.BERACHAIN]: IBERA_ADDRESS[ChainId.BERACHAIN],
}
