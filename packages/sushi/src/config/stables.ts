import { ChainId } from '../chain/index.js'
import { DAI, HONEY, USDC, USDT } from '../currency/index.js'

export const STABLES = {
  [ChainId.BERACHAIN_ARTIO]: [
    USDC[ChainId.BERACHAIN_ARTIO],
    HONEY[ChainId.BERACHAIN_ARTIO],
  ],
  [ChainId.BERACHAIN_BARTIO]: [
    USDC[ChainId.BERACHAIN_BARTIO],
    HONEY[ChainId.BERACHAIN_BARTIO],
    USDT[ChainId.BERACHAIN_BARTIO],
    DAI[ChainId.BERACHAIN_BARTIO],
  ],
} as const
