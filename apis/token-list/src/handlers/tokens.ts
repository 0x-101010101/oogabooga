import { Elysia, t } from '@oogabooga/utils'
import { ChainId } from 'sushi/chain'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  EXTRACTOR_SUPPORTED_CHAIN_IDS,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { Native } from 'sushi/currency'
import { NODE_ENV } from '../config.ts'

const DEFAULT_CHAIN_ID = ChainId.BERACHAIN_BARTIO.toString()
const tChainIds = t.Union(
  EXTRACTOR_SUPPORTED_CHAIN_IDS.map((id) => t.Literal(`${id}`)),
  {
    default: DEFAULT_CHAIN_ID,
  },
)

export const tokens = new Elysia().get(
  '/',
  ({ set, query, error }) => {
    set.headers['cache-control'] = 's-maxage=900, stale-while-revalidate=86400'

    // Repetition required due to type inference limitations
    const { chainId = DEFAULT_CHAIN_ID } = query
    const numericChainId = Number(chainId)
    const chainIdNumber = Number(chainId)
    if (!isExtractorSupportedChainId(chainIdNumber)) {
      return error(422, 'Unsupported chainId')
    }

    return [
      Native.onChain(numericChainId),
      ...(NODE_ENV === 'production'
        ? BASES_TO_CHECK_TRADES_AGAINST[numericChainId].filter(
            (token) => token.symbol !== 'TOOGA',
          )
        : BASES_TO_CHECK_TRADES_AGAINST[numericChainId]),
    ] as const
  },
  {
    query: t.Object({
      chainId: t.Optional(tChainIds),
    }),
  },
)
