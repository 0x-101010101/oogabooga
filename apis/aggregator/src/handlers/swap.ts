import type { Safe } from '@oogabooga/core'

import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { CHAIN_ID } from '../config'
import {
  getConnector,
  isSuccessfulQuote,
  type SuccessfulQuote,
  type SwapQuoteResponse,
} from '../connectors'
import { simulateQuoteWithOutput } from '../services/quote-simulator'
import { AGGREGATORS_BY_CHAIN, querySwapSchema, responseSchema } from '../types'
import {
  calculatePriceImpact,
  type WrappedQuote,
  wrapQuoteCalldata,
} from '../utils'

export const swapHandler = new Elysia({
  prefix: '/swap',
}).get(
  '',
  async ({
    query: { tokenIn, tokenOut, amount, to, maxSlippage, aggregators },
  }) => {
    const selectedAggregators = aggregators || AGGREGATORS_BY_CHAIN[CHAIN_ID]
    const quoteResults: Safe<SwapQuoteResponse>[] = await Promise.all(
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
            to:
              connector.name === 'oogaBooga'
                ? to
                : OB_EXECUTOR_ADDRESS[CHAIN_ID],
            maxSlippage,
          }),
        ),
    )

    const successfulQuotes: SuccessfulQuote[] = quoteResults
      .filter(isSuccessfulQuote)
      .map((quoteResult) => quoteResult[1])

    const quotesWithPriceImpact = await Promise.all(
      successfulQuotes.map(async (quote) => {
        const priceImpact = await calculatePriceImpact(quote, tokenIn, tokenOut)
        if (priceImpact) {
          return {
            ...quote,
            priceImpact,
          }
        }
        return quote
      }),
    )

    // Only calculate calldata if "to" parameter is specified
    if (!to) {
      // Filter out internalRouterAddr and internalCalldata when "to" is not provided
      return quotesWithPriceImpact.map((quote) => {
        const {
          internalRouterAddr: _internalRouterAddr,
          internalCalldata: _internalCalldata,
          ...quoteWithoutExecutionData
        } = quote
        return {
          ...quoteWithoutExecutionData,
        }
      })
    }

    // Filter quotes that have execution data
    const quotesWithExecutionData: SuccessfulQuote[] = successfulQuotes.filter(
      (quote) => quote.internalCalldata && quote.internalRouterAddr,
    )

    if (quotesWithExecutionData.length === 0) {
      logger.warning('No quotes with execution data found')
      return successfulQuotes
    }

    // sort the quotes by amountOut and get the top 2
    const sortedQuotes = quotesWithPriceImpact.sort(
      (a, b) => Number(b.amountOut) - Number(a.amountOut),
    )

    // Ensure we have exactly 2 quotes, with the second being zero if not enough results
    const competitorOneQuote = sortedQuotes[0]?.amountOut || 0n
    const competitorTwoQuote =
      sortedQuotes.length > 1 ? sortedQuotes[1]?.amountOut || 0n : 0n

    // Encode calldata for each quote with execution data
    const quotesWithCalldata = quotesWithPriceImpact
      .filter((quote) => quote.internalCalldata && quote.internalRouterAddr)
      .map((quote): WrappedQuote | null => {
        try {
          const wrappedQuote = wrapQuoteCalldata({
            amountIn: amount,
            quote,
            tokenIn,
            tokenOut,
            to,
            maxSlippage,
            competitorOneQuote,
            competitorTwoQuote,
          })
          return wrappedQuote
        } catch {
          return null
        }
      })
      .filter((quote): quote is WrappedQuote => quote !== null)

    const quotesWithGasEstimate = (
      await Promise.all(
        quotesWithCalldata.map(async (quote) => {
          const [simulationError, simulationResult] =
            await simulateQuoteWithOutput(quote, tokenIn, tokenOut, amount, to)
          if (simulationError) {
            return null
          }
          return {
            ...quote,
            gas: simulationResult.gasEstimate,
            simulationAmountOut: simulationResult.outputAmount,
          }
        }),
      )
    ).filter((quote) => !!quote)

    return quotesWithGasEstimate
  },
  {
    query: querySwapSchema,
    response: responseSchema,
  },
)
