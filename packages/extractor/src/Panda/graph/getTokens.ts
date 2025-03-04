import { safeError, safeResult } from '@oogabooga/core'
import { BASES_TO_CHECK_TRADES_AGAINST } from '@oogabooga/graph/config'

import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { _ } from '@oogabooga/core/radash'
import { ChainId, Token } from '@oogabooga/graph'

export const tokenListApi = edenTreaty<any>('http://localhost:83')
export type TokenApi = typeof tokenListApi

export async function getTokens(api: any, chainId: number) {
  const { data, error } = await api['token-list'].tokens.get({
    $query: {
      chainId: chainId.toString(),
    },
  })
  if (error) {
    return safeError(error)
  }

  const tokens = _.unique(
    [
      ...BASES_TO_CHECK_TRADES_AGAINST[ChainId.BERACHAIN],
      ...data.map(
        (t: any) =>
          new Token({
            address: t.address,
            chainId: ChainId.BERACHAIN,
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

export const getTokenUnique = async () => {
  const [err, tokens] = await getTokens(tokenListApi, ChainId.BERACHAIN)
  if (err) return
  const tokenPairs = tokens?.flatMap((tokenA, i) =>
    tokens.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
  )
  return Array.from(
    new Set(
      tokenPairs?.flatMap(([tokenA, tokenB]) => [
        tokenA.address,
        tokenB.address,
      ]),
    ),
  )
}
