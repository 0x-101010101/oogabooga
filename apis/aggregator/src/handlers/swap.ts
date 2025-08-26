import { AGGREGATORS_BY_CHAIN } from '@oogabooga/aggregator/types'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import {
  CHAIN_ID,
  getConnector,
  OOGA_DEPLOYER,
  quoteFetcher,
  quoteProcessor,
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
      referralCode,
    },
    set,
  }) => {
    // Initialize services

    const selectedAggregators = aggregators ?? AGGREGATORS_BY_CHAIN[CHAIN_ID]
    try {
      // Step 1: Fetch quotes from all aggregators
      const quotes = await quoteFetcher.fetchQuotes({
        tokenIn,
        tokenOut,
        amount,
        to,
        maxSlippage,
        oogaBoogaConnector: getConnector(CHAIN_ID, 'oogaBooga')!,
        validConnectors: selectedAggregators
          .map((id) => getConnector(CHAIN_ID, id))
          .filter((a) => a !== undefined),
        prefetchOogaBoogaQuote: true,
        shouldRejectAfterDelay: true,
      })

      // Step 2: Process quotes through the complete pipeline
      const [processError, processResult] = await quoteProcessor.processQuotes({
        quotes,
        tokenIn,
        tokenOut,
        to: to ?? OOGA_DEPLOYER,
        maxSlippage,
        amount,
        referralCode,
      })

      if (processError) {
        set.status = 400
        return {
          status: 'error',
          error:
            processError instanceof Error
              ? processError.message
              : 'Unknown error',
        }
      }

      const { processedQuotes } = processResult

      // Step 3: Return appropriate response based on whether execution is needed
      if (!to) {
        // Strip execution data when "to" parameter is not provided
        return quoteProcessor.stripExecutionData(processedQuotes)
      }

      return processedQuotes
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
    response: responseSchema,
    tags: ['Aggregator'],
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
