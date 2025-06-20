import { ChainId } from '../chain/index.js'
import { DAI, HONEY, type Token, USDC, USDT, USDT0 } from '../currency/index.js'

export const STABLES: { [chain in ChainId]: Token[] } = {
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
    // BYUSD[ChainId.BERACHAIN],
  ],
  [ChainId.BERACHAIN_BEPOLIA]: [HONEY[ChainId.BERACHAIN_BEPOLIA]],
  [ChainId.HYPER_EVM]: [USDT0[ChainId.HYPER_EVM]],
} as const
