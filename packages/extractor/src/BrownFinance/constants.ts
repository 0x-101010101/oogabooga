import {
  ChainId,
  HONEY_ADDRESS,
  IBGT_ADDRESS,
  LBGT_ADDRESS,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import type { BrownFiChainId } from '@oogabooga/graph/config'
import type { Address } from 'abitype'
import { type Hex, getAddress } from 'viem'

export const PRICE_FEED_IDS: Record<BrownFiChainId, Record<Hex, Address>> = {
  [ChainId.BERACHAIN]: {
    ['0x962088abcfdbdb6e30db2e340c8cf887d9efb311b1f2f17b155a63dbb6d40265']:
      WNATIVE_ADDRESS[80094],
    ['0x7d80a0d7344c6632c5ed2b85016f32aed4f831294e274739d92bb9e32df5b22f']:
      LBGT_ADDRESS[80094],
    ['0xc929105a1af143cbfc887c4573947f54422a9ca88a9e622d151b8abdf5c2962f']:
      IBGT_ADDRESS[80094],
    ['0xf67b033925d73d43ba4401e00308d9b0f26ab4fbd1250e8b5407b9eaade7e1f4']:
      HONEY_ADDRESS[80094],
  },
}

export const BROWN_FI_BLACK_LISTED_POOLS: Address[] = [
  getAddress('0xa044b1B56B35DC2eB1c120B9cB1735C6c572E7b3'),
  getAddress('0x183C02884646017559a9cd3b6455c7FDBC9e19f4'),
]
