import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { QuoteProcessingResult } from '@oogabooga/meta'
import { AGGREGATORS_BY_CHAIN, type AggregatorId } from '@oogabooga/meta/types'
import {
  CHAIN_ID,
  DEFAULT_REFERRAL_CODE,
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
      aggregatorsBlacklist,
      referralCode,
      simulate,
    },
    set,
  }) => {
    // Initialize services

    const selectedAggregators = _.unique(
      _.diff(
        aggregators ?? AGGREGATORS_BY_CHAIN[CHAIN_ID],
        aggregatorsBlacklist ?? [],
      ),
    ) as AggregatorId[]

    try {
      // Step 1: Fetch quotes from all aggregators
      const quotes = await quoteFetcher.fetchQuotes({
        tokenIn,
        tokenOut,
        amount,
        to,
        maxSlippage,
        oogaBoogaConnector: getConnector(CHAIN_ID, 'oogaBooga')!,
        connectorsWithoutOogaBooga: selectedAggregators
          .map((id) => getConnector(CHAIN_ID, id))
          .filter((a) => a !== undefined)
          .filter((a) => a.name !== 'oogaBooga'),
        referralCode: referralCode ?? DEFAULT_REFERRAL_CODE,
      })

      let processError: Error | undefined
      let processResult: QuoteProcessingResult | undefined
      if (simulate) {
        // Step 2: Process quotes through the complete pipeline
        ;[processError, processResult] = await quoteProcessor.processQuotes({
          quotes,
          tokenIn,
          tokenOut,
          to: to ?? OOGA_DEPLOYER,
          maxSlippage,
          amount,
          referralCode,
        })
      } else {
        ;[processError, processResult] =
          await quoteProcessor.processQuotesWithoutSimulation({
            quotes,
            tokenIn,
            tokenOut,
            to: to ?? OOGA_DEPLOYER,
            maxSlippage,
            amount,
            referralCode,
          })
      }

      // if processing fails, return empty data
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
