import {
  ChainId,
  HONEY_ADDRESS,
  IBGT_ADDRESS,
  LBGT_ADDRESS,
  USDC_ADDRESS,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph'
import type { BrownFiChainId } from '@oogabooga/graph/config'
import type { Address } from 'abitype'
import { getAddress, type Hex } from 'viem'

export const PRICE_FEED_IDS: Record<
  BrownFiChainId,
  Record<Hex, { asset: Address; id: Hex }>
> = {
  [ChainId.BERACHAIN]: {
    ['0x962088abcfdbdb6e30db2e340c8cf887d9efb311b1f2f17b155a63dbb6d40265']: {
      asset: WNATIVE_ADDRESS[80094],
      id: '0x962088abcfdbdb6e30db2e340c8cf887d9efb311b1f2f17b155a63dbb6d40265',
    },
    ['0x7d80a0d7344c6632c5ed2b85016f32aed4f831294e274739d92bb9e32df5b22f']: {
      asset: LBGT_ADDRESS[80094],
      id: '0x7d80a0d7344c6632c5ed2b85016f32aed4f831294e274739d92bb9e32df5b22f',
    },
    ['0xc929105a1af143cbfc887c4573947f54422a9ca88a9e622d151b8abdf5c2962f']: {
      asset: IBGT_ADDRESS[80094],
      id: '0xc929105a1af143cbfc887c4573947f54422a9ca88a9e622d151b8abdf5c2962f',
    },
    ['0xf67b033925d73d43ba4401e00308d9b0f26ab4fbd1250e8b5407b9eaade7e1f4']: {
      asset: HONEY_ADDRESS[80094],
      id: '0xf67b033925d73d43ba4401e00308d9b0f26ab4fbd1250e8b5407b9eaade7e1f4',
    },
    ['0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a']: {
      asset: USDC_ADDRESS[80094],
      id: '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
    },
  },
}

export const BROWN_FI_BLACK_LISTED_POOLS: Address[] = [
  getAddress('0xa044b1B56B35DC2eB1c120B9cB1735C6c572E7b3'),
  getAddress('0x183C02884646017559a9cd3b6455c7FDBC9e19f4'),
]
