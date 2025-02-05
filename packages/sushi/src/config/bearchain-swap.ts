import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

export const BERACHAIN_SWAP_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
]

export type BerachainSwapSupportedChainIds =
  (typeof BERACHAIN_SWAP_SUPPORTED_CHAIN_IDS)[number]

export const BERACHAIN_SWAP_SUBGRAPH: Record<
  BerachainSwapSupportedChainIds,
  string
> = {
  [ChainId.BERACHAIN_CARTIO]:
    'https://api.goldsky.com/api/public/project_clq1h5ct0g4a201x18tfte5iv/subgraphs/bex-subgraph/cartio-v0.0.3/gn',
  [ChainId.BERACHAIN]:
    'https://ponder-mainnet-indexer-production-testnet.up.railway.app/graphql',
}

export const BERACHAIN_SWAP_VAULT: Record<
  BerachainSwapSupportedChainIds,
  Address
> = {
  [ChainId.BERACHAIN_CARTIO]: '0x9C8a5c82e797e074Fe3f121B326b140CEC4bcb33',
  [ChainId.BERACHAIN]: '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
}
