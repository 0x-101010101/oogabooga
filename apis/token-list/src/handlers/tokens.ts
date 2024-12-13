import { Elysia, t } from '@oogabooga/core/elysia'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { Native } from 'sushi/currency'
import { getAddress } from 'viem'
import { DEFAULT_CHAIN_ID, NODE_ENV } from '../config'

const chainIdQuerySchema = t.Object({
  chainId: t.Optional(t.String({ default: DEFAULT_CHAIN_ID })),
})

export const tokens = new Elysia()
  .get(
    '',
    ({ set, error, query: { chainId } }) => {
      set.headers['cache-control'] = 's-maxage=450, stale-while-revalidate=900'

      const chainIdNumber = Number(chainId)
      if (!isExtractorSupportedChainId(chainIdNumber)) {
        return error(422, 'Unsupported chainId')
      }

      return [
        Native.onChain(chainIdNumber),
        ...(NODE_ENV === 'production'
          ? BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber].filter(
              (token) => token.symbol !== 'TOOGA',
            )
          : BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]),
      ]
    },
    { query: chainIdQuerySchema },
  )
  .get(
    '/tokens',
    ({ set, error, query: { chainId } }) => {
      set.headers['cache-control'] = 's-maxage=450, stale-while-revalidate=900'

      const chainIdNumber = Number(chainId)
      if (!isExtractorSupportedChainId(chainIdNumber)) {
        return error(422, 'Unsupported chainId')
      }

      const tokens = [
        Native.onChain(chainIdNumber),
        ...(NODE_ENV === 'production'
          ? BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber].filter(
              (token) => token.symbol !== 'TOOGA',
            )
          : BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]),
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
    { query: chainIdQuerySchema },
  )
