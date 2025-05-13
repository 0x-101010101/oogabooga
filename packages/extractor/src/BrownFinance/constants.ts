import {
  ChainId,
  IBGT_ADDRESS,
  LBGT_ADDRESS,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import type { BrownFiChainId } from '@oogabooga/graph/config'
import type { Address } from 'abitype'
import type { Hex } from 'viem'

export const PRICE_FEED_IDS: Record<BrownFiChainId, Record<Hex, Address>> = {
  [ChainId.BERACHAIN]: {
    ['0x962088abcfdbdb6e30db2e340c8cf887d9efb311b1f2f17b155a63dbb6d40265']:
      WNATIVE_ADDRESS[80094],
    ['0x7d80a0d7344c6632c5ed2b85016f32aed4f831294e274739d92bb9e32df5b22f']:
      LBGT_ADDRESS[80094],
    ['0xc929105a1af143cbfc887c4573947f54422a9ca88a9e622d151b8abdf5c2962f']:
      IBGT_ADDRESS[80094],
  },
}
