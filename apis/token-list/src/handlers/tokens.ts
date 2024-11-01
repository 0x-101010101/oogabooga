import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from 'sushi/chain'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { Native } from 'sushi/currency'
import { getAddress } from 'viem'
import { NODE_ENV } from '../config'

const DEFAULT_CHAIN_ID = ChainId.BERACHAIN_BARTIO.toString()

export const tokens = new Elysia()
  .get('/', ({ set, error }) => {
    set.headers['cache-control'] = 's-maxage=900, stale-while-revalidate=86400'

    const chainIdNumber = Number(DEFAULT_CHAIN_ID)
    if (!isExtractorSupportedChainId(chainIdNumber)) {
      return error(422, 'Unsupported chainId')
    }

    if (!BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]) {
      logger.warning('No bases to check trades against', {
        chainId: chainIdNumber,
      })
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
  })
  .get('/tokens', ({ set, error }) => {
    set.headers['cache-control'] = 's-maxage=900, stale-while-revalidate=86400'

    const chainIdNumber = Number(DEFAULT_CHAIN_ID)
    if (!isExtractorSupportedChainId(chainIdNumber)) {
      return error(422, 'Unsupported chainId')
    }

    if (!BASES_TO_CHECK_TRADES_AGAINST[chainIdNumber]) {
      logger.warning('No bases to check trades against', {
        chainId: chainIdNumber,
      })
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
  })
