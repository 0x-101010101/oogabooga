import { ChainId } from '../chain/index.js'

const MARGINAL_SUPPORTED_CHAIN_IDS = [ChainId.BERACHAIN] as const

export type MarginalSupportedChainId =
  (typeof MARGINAL_SUPPORTED_CHAIN_IDS)[number]

export const MARGINAL_FACTORY_ADDRESS: Record<
  MarginalSupportedChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN]: '0xB4c58A1b0d6Ed479E62120443C6702fCc848f0Fe',
}

export const MARGINAL_SUBGRAPH_URL: Record<MarginalSupportedChainId, string> = {
  [ChainId.BERACHAIN]:
    'https://api.studio.thegraph.com/query/83456/v1-marginal-berachain/version/latest',
}
