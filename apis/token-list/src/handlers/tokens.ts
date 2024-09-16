import { Elysia, logger, t } from '@oogabooga/utils'
import { ChainId } from 'sushi/chain'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  EXTRACTOR_SUPPORTED_CHAIN_IDS,
  isExtractorSupportedChainId,
} from 'sushi/config'
import { Native } from 'sushi/currency'
import { NODE_ENV } from '../config'

const DEFAULT_CHAIN_ID = ChainId.BERACHAIN_BARTIO.toString()
const tChainIds = t.Union(
  EXTRACTOR_SUPPORTED_CHAIN_IDS.map((id) => t.Literal(`${id}`)),
  {
    default: DEFAULT_CHAIN_ID,
  },
)

export const tokens = new Elysia().get(
  '/',
  ({ set, query: { chainId = DEFAULT_CHAIN_ID }, error }) => {
    set.headers['cache-control'] = 's-maxage=900, stale-while-revalidate=86400'

    // Repetition required due to type inference limitations
    const chainIdNumber = Number(chainId)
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
  },
  {
    query: t.Object({
      chainId: t.Optional(tChainIds),
    }),
  },
)
