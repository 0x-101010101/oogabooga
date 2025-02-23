import { ChainId } from '../chain/index.js'

const MARGINAL_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN,
] as const

export type MarginalSupportedChainId =
  (typeof MARGINAL_SUPPORTED_CHAIN_IDS)[number]

export const MARGINAL_FACTORY_ADDRESS: Record<
  MarginalSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_BARTIO]: '0x8a3B8cd1cf9B3e4E552a1F8d6C4BC4d3A97C5a6a',
  [ChainId.BERACHAIN]: '0xB4c58A1b0d6Ed479E62120443C6702fCc848f0Fe',
}

export const MARGINAL_SUBGRAPH_URL: Record<MarginalSupportedChainId, string> = {
  [ChainId.BERACHAIN_BARTIO]:
    'https://api.goldsky.com/api/public/project_clzskpdib2r6301oscaxh0lab/subgraphs/marginal-v1-bartio/1.0.2/gn',
  [ChainId.BERACHAIN]:
    'https://api.studio.thegraph.com/query/83456/v1-marginal-berachain/version/latest',
}
