import { safeError, safeResult } from '@oogabooga/core'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  type ExtractorSupportedChainId,
} from '@oogabooga/graph/config'
import { CHAIN_ID, type TokenApi } from './config'

import { _ } from '@oogabooga/core/radash'
import { Token } from '@oogabooga/graph'

export async function getTokens(
  api: TokenApi,
  chainId: ExtractorSupportedChainId,
) {
  const { data, error } = await api['token-list'].tokens.get({
    $query: {
      chainId: chainId,
    },
  })
  if (error) {
    return safeError(error)
  }

  const tokens = _.unique(
    [
      ...BASES_TO_CHECK_TRADES_AGAINST[CHAIN_ID],
      ...data.map(
        (t) =>
          new Token({
            address: t.address,
            chainId: CHAIN_ID,
            decimals: t.decimals,
            symbol: t.symbol,
            name: t.name,
            tokenURI: t.tokenURI,
          }),
      ),
    ],
    (t) => t.address,
  )

  return safeResult(tokens)
}
