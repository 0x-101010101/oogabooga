import { ChainId } from '../chain/index.js'
import { BYUSD, DAI, HONEY, USDC, USDT, USDT0 } from '../currency/index.js'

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
  // TODO: add remaining stables
  [ChainId.BERACHAIN_CARTIO]: [
    HONEY[ChainId.BERACHAIN_CARTIO],
    // USDC[ChainId.BERACHAIN_CARTIO],
    // USDT[ChainId.BERACHAIN_CARTIO],
  ],
  [ChainId.BERACHAIN]: [
    HONEY[ChainId.BERACHAIN],
    USDC[ChainId.BERACHAIN],
    USDT0[ChainId.BERACHAIN],
    BYUSD[ChainId.BERACHAIN],
  ],
} as const
