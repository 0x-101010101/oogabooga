import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import { AHONEY, AWBTC, AWETH, HONEY, WBTC, WETH } from '../currency'
import type { RToken } from '../tines'

export const BEND_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN_BARTIO] as const

export type BendChainId = (typeof BEND_SUPPORTED_CHAIN_IDS)[number]

export const BEND_VAULT_ADDRESS: Record<BendChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x30A3039675E5b5cbEA49d9a5eacbc11f9199B86D',
}

type BendPair = {
  vault: Address
  baseToken: RToken
  aToken: RToken
}

export const BEND_POOLS: Record<BendChainId, BendPair[]> = {
  [ChainId.BERACHAIN_BARTIO]: [
    {
      vault: BEND_VAULT_ADDRESS[ChainId.BERACHAIN_BARTIO],
      baseToken: HONEY[ChainId.BERACHAIN_BARTIO].toRToken,
      aToken: AHONEY[ChainId.BERACHAIN_BARTIO].toRToken,
    },
    {
      vault: BEND_VAULT_ADDRESS[ChainId.BERACHAIN_BARTIO],
      baseToken: WBTC[ChainId.BERACHAIN_BARTIO].toRToken,
      aToken: AWBTC[ChainId.BERACHAIN_BARTIO].toRToken,
    },
    {
      vault: BEND_VAULT_ADDRESS[ChainId.BERACHAIN_BARTIO],
      baseToken: WETH[ChainId.BERACHAIN_BARTIO].toRToken,
      aToken: AWETH[ChainId.BERACHAIN_BARTIO].toRToken,
    },
  ],
}
