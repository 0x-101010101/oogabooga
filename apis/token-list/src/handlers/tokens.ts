import { Elysia, t } from '@oogabooga/core/elysia'
import { _ } from '@oogabooga/core/radash'
import { Native } from 'sushi'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { getAddress, zeroAddress } from 'viem'
import { DEFAULT_CHAIN_ID, tokenService } from '../config'
import { ClientService } from '../types'

const tokenListQuerySchema = t.Object({
  chainId: t.Optional(t.String({ default: DEFAULT_CHAIN_ID })),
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
  async ({ set, error, query: { chainId } }) => {
    set.headers['cache-control'] = 's-maxage=450, stale-while-revalidate=900'

    const chainIdNumber = Number(chainId)
    if (!isExtractorSupportedChainId(chainIdNumber)) {
      return error(422, 'Unsupported chainId')
    }

    const tradeBases = [
      { ...Native.onChain(chainIdNumber), address: zeroAddress },
      ...BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber],
    ]

    const tokens = await tokenService
      .getTokens(chainIdNumber)
      .then((tokens) => tokens.map((t) => ({ ...t, isNative: false })))

    const combinedTokens = _.unique(
      [...tradeBases, ...tokens],
      (t) => t.address,
    )

    return combinedTokens.map((token) => ({
      decimals: token.decimals,
      symbol: token.symbol,
      name: token.name,
      isNative: token.isNative,
      tokenURI: token.tokenURI,
      address: getAddress(token.address),
      tags: token.tags,
    }))
  },
  { query: tokenListQuerySchema },
)
