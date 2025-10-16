import { Elysia, t, tEnumNumberLiteral } from '@oogabooga/core/elysia'
import { Native } from '@oogabooga/graph'
import { TOKEN_LIST_SUPPORTED_CHAIN_IDS } from '@oogabooga/tokens'
import { getAddress } from 'viem'
import { DEFAULT_CHAIN_ID, tokenService } from '../config'

const tokenListQuerySchema = t.Object({
  chainId: t.Optional(
    tEnumNumberLiteral(TOKEN_LIST_SUPPORTED_CHAIN_IDS, DEFAULT_CHAIN_ID),
  ),
})

export const tokens = new Elysia().get(
  '/tokens',
  async ({ set, query: { chainId = DEFAULT_CHAIN_ID } }) => {
    set.headers['cache-control'] = 'no-store, s-maxage=30'

    const tokens = await tokenService
      .getTokens(chainId)
      .then((tokens) => tokens.map((t) => ({ ...t, isNative: false })))

    const combinedTokens = [
      { ...Native.onChain(chainId), onTwap: false },
      ...tokens,
    ]

    return combinedTokens.map((token) => ({
      decimals: token.decimals,
      symbol: token.symbol,
      name: token.name,
      isNative: token.isNative,
      tokenURI: token.tokenURI,
      address: getAddress(token.address),
      tags: token.tags,
      onTwap: token.onTwap,
    }))
  },
  { query: tokenListQuerySchema },
)
