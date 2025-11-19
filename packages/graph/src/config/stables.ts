import { ChainId } from '../chain/index.js'
import { HONEY, type Token, USDC, USDT0 } from '../currency/index.js'

export const STABLES = {
  [ChainId.BERACHAIN]: [
    HONEY[ChainId.BERACHAIN],
    USDC[ChainId.BERACHAIN],
    USDT0[ChainId.BERACHAIN],
    // BYUSD[ChainId.BERACHAIN],
  ],
  [ChainId.BERACHAIN_BEPOLIA]: [HONEY[ChainId.BERACHAIN_BEPOLIA]],
  [ChainId.HYPER_EVM]: [USDT0[ChainId.HYPER_EVM]],
  [ChainId.BOTANIX]: [USDC[ChainId.BOTANIX]],
  [ChainId.MONAD]: [USDC[ChainId.MONAD], USDT0[ChainId.MONAD]],
} as const satisfies Record<ChainId, Token[]>
