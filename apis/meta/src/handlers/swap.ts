import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import {
  AGGREGATORS_BY_CHAIN,
  type AggregatorId,
  type SimulatedQuoteWithoutInternalData,
} from '@oogabooga/meta/types'
import {
  CHAIN_ID,
  DEFAULT_REFERRAL_CODE,
  getConnector,
  OOGA_DEPLOYER,
  quoteFetcher,
  quoteProcessor,
  responseCache,
  SIMULATION_BLACKLIST,
} from '../config'
import {
  errorResponseSchema,
  querySwapSchema,
  responseSchema,
} from '../schemas'

export const swapHandler = new Elysia({
  prefix: '/swap',
}).get(
  '',
  async ({
    query: {
      tokenIn,
      tokenOut,
      amount,
      to,
      maxSlippage,
      aggregators,
      aggregatorsBlacklist,
      referralCode,
      simulate,
    },
    set,
  }) => {
    // Check if simulation is blacklisted for this chain
    if (simulate && SIMULATION_BLACKLIST.includes(CHAIN_ID)) {
      set.status = 400
      return {
        status: 'error',
        error: 'Simulation is not supported on this chain',
      }
    }

    const selectedAggregators = _.unique(
      _.diff(
        aggregators ?? AGGREGATORS_BY_CHAIN[CHAIN_ID],
        aggregatorsBlacklist ?? [],
      ),
    ) as AggregatorId[]

    try {
      // try to get cached responses first
      const cachedQuotes = await responseCache.getResponses(
        tokenIn,
        tokenOut,
        amount,
        maxSlippage,
        selectedAggregators,
      )

      if (cachedQuotes && cachedQuotes.length === selectedAggregators.length) {
        return cachedQuotes
      }

      const notCachedAggregators = selectedAggregators.filter(
        (aggregator) =>
          !cachedQuotes.some((quote) => quote.aggregator === aggregator),
      )

      // Step 1: Fetch quotes from all aggregators that are not cached
      // only do this if oogaBooga is not in the cached quotes
      const quotes = await quoteFetcher.fetchQuotes({
        tokenIn,
        tokenOut,
        amount,
        to,
        maxSlippage,
        oogaBoogaConnector: getConnector(CHAIN_ID, 'oogaBooga')!,
        alwaysIncludeOogaBooga: !cachedQuotes.some(
          (quote) => quote.aggregator === 'oogaBooga',
        ),
        connectors: notCachedAggregators
          .map((id) => getConnector(CHAIN_ID, id))
          .filter((a) => a !== undefined)
          .filter((a) => a.name !== 'oogaBooga'),
        referralCode: referralCode ?? DEFAULT_REFERRAL_CODE,
      })

      // Step 2: Process quotes through the appropriate pipeline
      const [processError, processResult] = simulate
        ? await quoteProcessor.processQuotes({
            quotes,
            tokenIn,
            tokenOut,
            to: to ?? OOGA_DEPLOYER,
            maxSlippage,
            amount,
            referralCode,
          })
        : await quoteProcessor.processQuotesWithoutSimulation({
            quotes,
            tokenIn,
            tokenOut,
            to: to ?? OOGA_DEPLOYER,
            maxSlippage,
            amount,
            referralCode,
          })

      // Handle processing errors
      if (processError) {
        logger.error('Error processing quotes:', processError)
        set.status = 400
        return {
          status: 'error',
          error:
            processError instanceof Error ? processError.message : processError,
        }
      }

      const { processedQuotes } = processResult!

      // Cache responses (only for simulation mode)
      if (simulate) {
        // this is not awaited on purpose, we want to cache the quotes even if it takes longer than sending the response to the client
        responseCache.setResponses(
          tokenIn,
          tokenOut,
          amount,
          maxSlippage,
          processedQuotes as SimulatedQuoteWithoutInternalData[],
        )
      }

      // Handle response formatting
      if (!to) {
        // Strip execution data when "to" parameter is not provided
        return quoteProcessor.stripExecutionData(processedQuotes)
      }

      return [...(cachedQuotes ?? []), ...processedQuotes]
    } catch (error) {
      logger.error(
        'Error processing swap quotes:',
        error instanceof Error ? error.message : 'Unknown error',
      )
      set.status = 400
      return {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  },
  {
    query: querySwapSchema,
    response: {
      200: responseSchema,
      400: errorResponseSchema,
    },
    tags: ['Meta Aggregator'],
    description: 'Swap tokens',
    summary: 'Swap tokens',
    responses: {
      200: {
        description: 'The swap quotes',
        content: {
          'application/json': {
            schema: responseSchema,
          },
        },
      },
      400: {
        description: 'Error',
        content: {
          'application/json': {
            schema: errorResponseSchema,
          },
        },
      },
    },
  },
)
