import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'
import {
  HONEY,
  IBERA,
  WEHONEY,
  WEIBERA,
  WEWBERA_LEND,
  WEWGBERA,
  WGBERA,
  WNATIVE,
} from '../currency/tokens.js'

const WEBERA_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN,
] as const

export type WeberaSupportedChainId = (typeof WEBERA_SUPPORTED_CHAIN_IDS)[number]

export const WEBERA_VAULTS: Record<
  WeberaSupportedChainId,
  {
    vault: Address
    asset: Address
  }[]
> = {
  [ChainId.BERACHAIN_BARTIO]: [
    {
      vault: WEHONEY[ChainId.BERACHAIN_BARTIO].address,
      asset: HONEY[ChainId.BERACHAIN_BARTIO].address,
    },
  ],
  [ChainId.BERACHAIN]: [
    {
      vault: WEHONEY[ChainId.BERACHAIN].address,
      asset: HONEY[ChainId.BERACHAIN].address,
    },
    // This is a one way pool, so avoiding for now
    // {
    //   vault: WEWBERA_LST[ChainId.BERACHAIN].address,
    //   asset: WNATIVE[ChainId.BERACHAIN].address,
    // },
    {
      vault: WEWBERA_LEND[ChainId.BERACHAIN].address,
      asset: WNATIVE[ChainId.BERACHAIN].address,
    },
    // Need to test a bit further
    {
      vault: WEIBERA[ChainId.BERACHAIN].address,
      asset: IBERA[ChainId.BERACHAIN].address,
    },
    {
      vault: WEWGBERA[ChainId.BERACHAIN].address,
      asset: WGBERA[ChainId.BERACHAIN].address,
    },
    // {
    //   vault: WENECT[ChainId.BERACHAIN].address,
    //   asset: NECT[ChainId.BERACHAIN].address,
    // },
  ],
}
