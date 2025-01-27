import { Elysia, t } from '@oogabooga/core/elysia'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { Native } from 'sushi/currency'
import { getAddress } from 'viem'
import { DEFAULT_CHAIN_ID, NODE_ENV } from '../config'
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

export const tokens = new Elysia()
  .get(
    '',
    ({ set, error, query: { chainId, client } }) => {
      set.headers['cache-control'] = 's-maxage=450, stale-while-revalidate=900'

      const chainIdNumber = Number(chainId)
      if (!isExtractorSupportedChainId(chainIdNumber)) {
        return error(422, 'Unsupported chainId')
      }

      const tradeBases =
        client && client === ClientService.TRADE_A_THON
          ? BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET[
              chainIdNumber
            ]
          : BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]

      return [
        Native.onChain(chainIdNumber),
        ...(NODE_ENV === 'production'
          ? tradeBases.filter((token) => token.symbol !== 'TOOGA')
          : tradeBases),
      ]
    },
    { query: tokenListQuerySchema },
  )
  .get(
    '/tokens',
    ({ set, error, query: { chainId, client } }) => {
      set.headers['cache-control'] = 's-maxage=450, stale-while-revalidate=900'

      const chainIdNumber = Number(chainId)
      if (!isExtractorSupportedChainId(chainIdNumber)) {
        return error(422, 'Unsupported chainId')
      }

      const tradeBases =
        client && client === ClientService.TRADE_A_THON
          ? BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET[
              chainIdNumber
            ]
          : BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]

      const tokens = [
        Native.onChain(chainIdNumber),
        ...(NODE_ENV === 'production'
          ? tradeBases.filter((token) => token.symbol !== 'TOOGA')
          : tradeBases),
      ]

      return tokens.map((token) => ({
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
