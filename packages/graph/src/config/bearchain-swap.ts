import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

export const BERACHAIN_SWAP_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN]

export type BerachainSwapSupportedChainIds =
  (typeof BERACHAIN_SWAP_SUPPORTED_CHAIN_IDS)[number]

export const BERACHAIN_SWAP_SUBGRAPH: Record<
  BerachainSwapSupportedChainIds,
  string
> = {
  [ChainId.BERACHAIN]:
    'https://ponder-mainnet-indexer-production-testnet.up.railway.app/graphql',
}

export const BERACHAIN_SWAP_VAULT: Record<
  BerachainSwapSupportedChainIds,
  Address
> = {
  [ChainId.BERACHAIN]: '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
}
