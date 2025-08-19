import type { Safe } from '@oogabooga/core'

import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { encodeFunctionData, zeroAddress } from 'viem'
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
  calculateSlippage,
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

    // Filter quotes that have execution data
    const quotesWithExecutionData: SuccessfulQuote[] = successfulQuotes.filter(
      (quote) =>
        (quote.aggregator === 'oogaBooga'
          ? quote.oogaCalldata
          : quote.internalCalldata) && quote.internalRouterAddr,
    )

    if (quotesWithExecutionData.length === 0) {
      logger.warning('No quotes with execution data found')
      return successfulQuotes
    }

    // sort the quotes by amountOut and get the top 2
    const sortedQuotes = quotesWithExecutionData.sort(
      (a, b) => Number(b.amountOut) - Number(a.amountOut),
    )

    // Ensure we have exactly 2 quotes, with the second being zero if not enough results
    const competitorOneQuote = sortedQuotes[0]?.amountOut || 0n
    const competitorTwoQuote =
      sortedQuotes.length > 1 ? sortedQuotes[1]?.amountOut || 0n : 0n

    // Encode calldata for each quote with execution data
    const quotesWithCalldata = quotesWithExecutionData
      .filter(
        (quote) =>
          (quote.aggregator === 'oogaBooga'
            ? quote.oogaCalldata
            : quote.internalCalldata) && quote.internalRouterAddr,
      )
      .map((quote): WrappedQuote | null => {
        try {
          const wrappedQuote = wrapQuoteCalldata({
            amountIn: amount,
            quote,
            tokenIn,
            tokenOut,
            to: to || zeroAddress,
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

    const simulatedQuotes = (
      await Promise.all(
        quotesWithCalldata.map(async (quote) => {
          const [simulationError, simulationResult] =
            await simulateQuoteWithOutput(
              quote,
              tokenIn,
              tokenOut,
              amount,
              to || zeroAddress,
            )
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

    const simulatedQuotesWithPriceImpact = await Promise.all(
      simulatedQuotes.map(async (quote) => {
        const priceImpact = await calculatePriceImpact(quote, tokenIn, tokenOut)
        // TODO: calculate new outputMin
        if (quote.aggregator === 'oogaBooga') {
          if (!quote.oogaCalldata) throw new Error('Missing oogaCalldata')

          return {
            ...quote,
            priceImpact,
            calldata: encodeFunctionData({
              abi: OBRouterAbi,
              functionName: 'swap',
              args: [
                {
                  inputToken: quote.oogaCalldata.swapTokenInfo.inputToken,
                  inputAmount: quote.oogaCalldata.swapTokenInfo.inputAmount,
                  outputToken: quote.oogaCalldata.swapTokenInfo.outputToken,
                  outputQuote: quote.simulationAmountOut,
                  outputMin: calculateSlippage(
                    quote.simulationAmountOut,
                    maxSlippage,
                  ),
                  outputReceiver:
                    quote.oogaCalldata.swapTokenInfo.outputReceiver,
                },
                quote.oogaCalldata.pathDefinition,
                quote.oogaCalldata.executor,
                quote.oogaCalldata.referralCode,
              ],
            }),
          }
        } else {
          return { ...quote, priceImpact }
        }
      }),
    )

    // Only calculate calldata if "to" parameter is specified
    if (!to) {
      // Filter out internalRouterAddr and internalCalldata when "to" is not provided
      return simulatedQuotesWithPriceImpact.map((quote) => {
        const {
          routerAddr: _,
          calldata: __,
          ...quoteWithoutExecutionData
        } = quote
        return {
          ...quoteWithoutExecutionData,
        }
      })
    }

    return simulatedQuotesWithPriceImpact
  },
  {
    query: querySwapSchema,
    response: responseSchema,
  },
)
