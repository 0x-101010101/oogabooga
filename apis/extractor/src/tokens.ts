import { safeErrorStr, safeResult } from '@oogabooga/core'
import { _ } from '@oogabooga/core/radash'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  type ExtractorSupportedChainId,
} from '@oogabooga/graph/config'
import { Token } from '@oogabooga/graph/currency'
import { CHAIN_ID, type TokenApi } from './config'

export async function getTokens(
  api: TokenApi,
  chainId: ExtractorSupportedChainId,
) {
  const { data, error } = await api['token-list'].tokens.get({
    query: {
      chainId: chainId,
    },
  })
  if (error) {
    return safeErrorStr(error.value.message ?? 'get tokens failed')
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
