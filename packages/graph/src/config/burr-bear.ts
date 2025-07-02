import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

export const BURR_BEAR_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN]

export type BurrBearSupportedChainIds =
  (typeof BURR_BEAR_SUPPORTED_CHAIN_IDS)[number]

export const BURR_BEAR_SUBGRAPH: Record<BurrBearSupportedChainIds, string> = {
  [ChainId.BERACHAIN]:
    'https://api.goldsky.com/api/public/project_cluukfpdrw61a01xag6yihcuy/subgraphs/berachain/prod/gn',
}

export const BURR_BEAR_VAULT: Record<BurrBearSupportedChainIds, Address> = {
  [ChainId.BERACHAIN]: '0xBE09E71BDc7b8a50A05F7291920590505e3C7744',
}
