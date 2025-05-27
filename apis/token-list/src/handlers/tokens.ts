import { Elysia, t, tEnumNumberLiteral } from '@oogabooga/core/elysia'
import { Native } from '@oogabooga/graph'
import { TOKEN_LIST_SUPPORTED_CHAIN_IDS } from '@oogabooga/tokens'
import { getAddress } from 'viem'
import { DEFAULT_CHAIN_ID, tokenService } from '../config'
import { ClientService } from '../types'

const tokenListQuerySchema = t.Object({
  chainId: t.Optional(
    tEnumNumberLiteral(TOKEN_LIST_SUPPORTED_CHAIN_IDS, DEFAULT_CHAIN_ID),
  ),
  client: t.Optional(
    t.Union(
      [
        t.Literal(ClientService.SWAP, { title: 'Swap' }),
        t.Literal(ClientService.TRADE_A_THON, { title: 'Trade-A-Thon' }),
      ],
      {
        example: ClientService.TRADE_A_THON,
      },
    ),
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
