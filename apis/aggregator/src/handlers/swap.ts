import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID } from '../config'
import { getConnector, isSuccessfulQuote } from '../connectors'
import { AGGREGATORS_BY_CHAIN, querySwapSchema } from '../types'

export const swapHandler = new Elysia({
  prefix: '/swap',
}).get(
  '',
  async ({
    query: { tokenIn, tokenOut, amount, to, maxSlippage, aggregators },
  }) => {
    const selectedAggregators = aggregators || AGGREGATORS_BY_CHAIN[CHAIN_ID]
    const quoteResults = await Promise.all(
      selectedAggregators
        .map((aggregatorName) => {
          const connector = getConnector(CHAIN_ID, aggregatorName)
          if (!connector) {
            logger.warning(`Connector not found for ${aggregatorName}`)
          }
          return connector
        })
        .filter((c) => !!c)
        .map(async (connector) =>
          connector.getSwapQuote({
            tokenIn,
            tokenOut,
            amount,
            to,
            maxSlippage,
          }),
        ),
    )

    return quoteResults
      .filter(isSuccessfulQuote)
      .map(([, swapQuery]) => swapQuery)
  },
  {
    query: querySwapSchema,
  },
)
