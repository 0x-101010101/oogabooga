import { t, tEnumNumberLiteral } from '@oogabooga/core/elysia'
import { ChainId } from '@oogabooga/graph/chain'
import { EXTRACTOR_SUPPORTED_CHAIN_IDS } from '@oogabooga/graph/config'

export const analyticsSupportedchainIdschema = tEnumNumberLiteral(
  EXTRACTOR_SUPPORTED_CHAIN_IDS,
  ChainId.BERACHAIN,
)

export const extractorChainIdQuery = t.Object({
  chainId: analyticsSupportedchainIdschema,
})
