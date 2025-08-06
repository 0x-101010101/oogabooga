import type { Safe } from '@oogabooga/core'

import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { AGGREGATOR_TYPE_MAP, CHAIN_ID, DEFAULT_REFERRAL_CODE } from '../config'
import {
  getConnector,
  isSuccessfulQuote,
  type SuccessfulQuote,
  type SwapQuoteResponse,
} from '../connectors'
import { RouteFactory, type SwapTokenInfo } from '../services/routeFactory'
import { AGGREGATORS_BY_CHAIN, querySwapSchema } from '../types'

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

    // Only calculate calldata if "to" parameter is specified
    if (!to) {
      return successfulQuotes
    }

    // Filter quotes that have execution data
    const quotesWithExecutionData: SuccessfulQuote[] = successfulQuotes.filter(
      (quote) => quote.calldata && quote.routerAddr,
    )

    if (quotesWithExecutionData.length === 0) {
      logger.warning('No quotes with execution data found')
      return successfulQuotes
    }

    const routeFactory = new RouteFactory()
    // sort the quotes by amountOut and get the top 2
    const sortedQuotes = quotesWithExecutionData.sort(
      (a, b) => Number(b.amountOut) - Number(a.amountOut),
    )

    // Ensure we have exactly 2 quotes, with the second being zero if not enough results
    const competitorOneQuote = sortedQuotes[0]?.amountOut || 0n
    const competitorTwoQuote =
      sortedQuotes.length > 1 ? sortedQuotes[1]?.amountOut || 0n : 0n

    // Encode calldata for each quote with execution data
    const quotesWithCalldata = quotesWithExecutionData.map((quote) => {
      // no need to encode calldata for OBRouter
      if (quote.aggregator === 'oogaBooga') {
        return quote
      }

      // Create SwapTokenInfo for this specific quote
      const swapTokenInfo: SwapTokenInfo = {
        inputToken: tokenIn,
        inputAmount: quote.amountIn,
        outputToken: tokenOut,
        outputQuote: quote.amountOut,
        outputMin:
          (quote.amountOut * BigInt(10000 - 10000 * maxSlippage)) /
          BigInt(10000),
        outputReceiver: to,
      }

      // Create aggregator-based swap calldata for this quote
      const obRouterCalldata = routeFactory.createAggregatorSwapCalldata({
        tokenInfo: swapTokenInfo,
        outputToken: tokenOut,
        aggregatorRouter: quote.routerAddr!, // routerAddr is guaranteed to be non-null here, as we have a check above
        aggregatorData: quote.calldata!, // calldata is guaranteed to be non-null here, as we have a check above
        aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
        executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
        referralCode: DEFAULT_REFERRAL_CODE,
        quote: quote.amountOut,
        value: quote.value || 0n,
        competitorOneQuote: competitorOneQuote,
        competitorTwoQuote: competitorTwoQuote,
      })

      return {
        amountIn: quote.amountIn,
        amountOut: quote.amountOut,
        fee: quote.fee,
        route: quote.route,
        hasExecutionArgs: true,
        gas: quote.gas,
        value: quote.value || 0n,
        priceImpact: quote.priceImpact,
        routerAddr: OB_ROUTER_ADDRESS[CHAIN_ID],
        calldata: obRouterCalldata,
        aggregator: quote.aggregator,
      }
    })

    return quotesWithCalldata
  },
  {
    query: querySwapSchema,
  },
)
