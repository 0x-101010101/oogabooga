import { ChainId } from '../chain/index.js'
import { DAI, HONEY, USDC, USDT } from '../currency/index.js'
import type { RToken } from '../tines/index.js'

export const HONEYSWAP_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type HoneySwapChainId = (typeof HONEYSWAP_SUPPORTED_CHAIN_IDS)[number]

export const HONEYSWAP_FACTORY_ADDRESS: Record<
  HoneySwapChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0xAd1782b2a7020631249031618fB1Bd09CD926b31',
}

export const HONEYSWAP_HONEY: Record<HoneySwapChainId, RToken> = {
  [ChainId.BERACHAIN_BARTIO]: HONEY[ChainId.BERACHAIN_BARTIO].toRToken,
}

export const HONEYSWAP_FEE = 0.005

export const HONEYSWAP_ASSETS: Record<HoneySwapChainId, RToken[]> = {
  [ChainId.BERACHAIN_BARTIO]: [
    USDC[ChainId.BERACHAIN_BARTIO].toRToken,
    DAI[ChainId.BERACHAIN_BARTIO].toRToken,
    USDT[ChainId.BERACHAIN_BARTIO].toRToken,
  ],
}
