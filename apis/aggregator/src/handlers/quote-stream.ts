import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { CHAIN_ID, OOGA_DEPLOYER } from '../config'
import type { SimulatedQuote, SwapQuoteResponse } from '../connectors'
import { QuoteFetcher } from '../services/quote-fetcher'
import { QuoteProcessor } from '../services/quote-processor'
import {
  AGGREGATORS_BY_CHAIN,
  type AggregatorId,
  type QuerySwapParams,
  querySwapSchema,
} from '../types'

// 7s
const POLLING_INTERVAL_MS = 7_000
const HEARTBEAT_INTERVAL_MS = 30000
const MAX_POLLS = Math.floor((60 * 1000) / POLLING_INTERVAL_MS) // 1 minutes
const MAX_STREAM_DURATION_MS = 2 * 60 * 1000 // 2 minutes

type QuoteStreamEvent = {
  aggregator: AggregatorId
  quote: SimulatedQuote
  timestamp: number
}

type ErrorEvent = {
  aggregator: AggregatorId
  message: string
  timestamp: number
}

type SSEEvent = {
  event: 'connected' | 'quote' | 'error' | 'heartbeat'
  data: string
}

async function fetchQuote(
  aggregatorId: AggregatorId,
  params: QuerySwapParams,
): Promise<SSEEvent> {
  try {
    const quoteFetcher = new QuoteFetcher()

    // Fetch quotes for this specific aggregator
    const quotes = await quoteFetcher.fetchQuotes({
      tokenIn: params.tokenIn,
      tokenOut: params.tokenOut,
      amount: params.amount,
      to: params.to,
      maxSlippage: params.maxSlippage,
      aggregators: [aggregatorId],
    })

    if (quotes.length === 0) {
      return createErrorEvent(aggregatorId, 'No quotes received')
    }

    return await createQuoteEvent(aggregatorId, quotes[0], params)
  } catch (error) {
    logger.warning(`Failed to fetch quote for ${aggregatorId}:`, error)
    return createErrorEvent(aggregatorId, 'Failed to fetch quote')
  }
}

async function createQuoteEvent(
  aggregator: AggregatorId,
  quote: SwapQuoteResponse,
  params: QuerySwapParams,
): Promise<SSEEvent> {
  if (quote.status !== 'Success') {
    return createErrorEvent(aggregator, 'Invalid quote')
  }

  try {
    const quoteProcessor = new QuoteProcessor()

    // Process the single quote through the pipeline (includes rewrapping)
    const [processError, processedQuote] =
      await quoteProcessor.processSingleQuote({
        quote,
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        to: params.to ?? OOGA_DEPLOYER,
        maxSlippage: params.maxSlippage,
        amount: params.amount,
      })

    if (processError) {
      return createErrorEvent(
        aggregator,
        `Quote processing failed: ${processError.message}`,
      )
    }

    if (!processedQuote) {
      return createErrorEvent(aggregator, 'Quote processing failed')
    }

    if (!params.to) {
      // Filter out execution data when "to" is not provided
      const filteredQuote =
        quoteProcessor.stripExecutionDataSingleQuote(processedQuote)

      return {
        event: 'quote',
        data: JSON.stringify({
          aggregator,
          quote: filteredQuote,
          timestamp: Date.now(),
        }),
      }
    }

    const event: QuoteStreamEvent = {
      aggregator,
      quote: processedQuote,
      timestamp: Date.now(),
    }

    return {
      event: 'quote',
      data: JSON.stringify(event),
    }
  } catch (error) {
    logger.error(`Error in createQuoteEvent for ${aggregator}`, error, {
      aggregator,
      tokenIn: params.tokenIn,
      tokenOut: params.tokenOut,
      amount: params.amount.toString(),
    })

    if (error instanceof Error) {
      return createErrorEvent(
        aggregator,
        `Failed to wrap quote: ${error.message}`,
      )
    }
    return createErrorEvent(aggregator, 'Failed to wrap quote')
  }
}

const createErrorEvent = (
  aggregator: AggregatorId,
  message: string,
): SSEEvent => {
  const error: ErrorEvent = {
    aggregator,
    message,
    timestamp: Date.now(),
  }

  return {
    event: 'error',
    data: JSON.stringify(error),
  }
}

const createHeartbeatEvent = (): SSEEvent => ({
  event: 'heartbeat',
  data: JSON.stringify({ timestamp: Date.now() }),
})

const createConnectedEvent = (aggregators: AggregatorId[]): SSEEvent => ({
  event: 'connected',
  data: JSON.stringify({
    message: 'Connected to quote stream',
    aggregators,
  }),
})

async function* generateQuoteStream(
  params: QuerySwapParams,
  aggregators: AggregatorId[],
  signal?: AbortSignal,
): AsyncGenerator<string> {
  yield formatSSEMessage(createConnectedEvent(aggregators))

  const streamStartTime = Date.now()
  let lastHeartbeat = Date.now()
  const pollCounters = new Map<AggregatorId, number>()
  const activePollers = new Set<AggregatorId>(aggregators)

  for (const aggregator of aggregators) {
    pollCounters.set(aggregator, 0)
  }

  const resultQueue: string[] = []

  const pollAggregator = async (aggregatorId: AggregatorId) => {
    while (
      activePollers.has(aggregatorId) &&
      Date.now() - streamStartTime < MAX_STREAM_DURATION_MS &&
      !signal?.aborted
    ) {
      const currentCount = pollCounters.get(aggregatorId) || 0

      if (currentCount >= MAX_POLLS) {
        activePollers.delete(aggregatorId)
        break
      }

      pollCounters.set(aggregatorId, currentCount + 1)

      try {
        const result = await fetchQuote(aggregatorId, params)
        resultQueue.push(formatSSEMessage(result))
      } catch (error) {
        logger.error(`Error in polling loop for ${aggregatorId}`, error)
        resultQueue.push(
          formatSSEMessage(createErrorEvent(aggregatorId, 'Polling error')),
        )
      }

      await new Promise((resolve) => setTimeout(resolve, POLLING_INTERVAL_MS))
    }
  }

  const pollerPromises = aggregators.map(pollAggregator)

  while (
    activePollers.size > 0 &&
    Date.now() - streamStartTime < MAX_STREAM_DURATION_MS &&
    !signal?.aborted
  ) {
    while (resultQueue.length > 0) {
      const result = resultQueue.shift()
      if (result) yield result
    }

    const now = Date.now()
    if (now - lastHeartbeat > HEARTBEAT_INTERVAL_MS) {
      yield formatSSEMessage(createHeartbeatEvent())
      lastHeartbeat = now
    }

    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  await Promise.all(pollerPromises)

  while (resultQueue.length > 0) {
    const result = resultQueue.shift()
    if (result) yield result
  }

  const isTimedOut = Date.now() - streamStartTime >= MAX_STREAM_DURATION_MS
  const wasAborted = signal?.aborted || false

  yield formatSSEMessage({
    event: 'complete',
    data: JSON.stringify({
      message: wasAborted
        ? 'Stream completed (client disconnected)'
        : isTimedOut
          ? 'Stream completed (timed out)'
          : 'Stream completed',
      timestamp: Date.now(),
      duration: Date.now() - streamStartTime,
      timedOut: isTimedOut,
      aborted: wasAborted,
    }),
  })
}

function formatSSEMessage(
  event: SSEEvent | { event: string; data: string },
): string {
  return `event: ${event.event}\ndata: ${event.data}\n\n`
}

export const quoteStreamHandler = new Elysia({
  prefix: '/stream',
}).get(
  '/swap',
  ({ query, set, request }) => {
    const selectedAggregators =
      query.aggregators || AGGREGATORS_BY_CHAIN[CHAIN_ID]

    // Set SSE headers
    set.headers['content-type'] = 'text/event-stream'
    set.headers['cache-control'] = 'no-cache'
    set.headers['connection'] = 'keep-alive'

    return generateQuoteStream(query, selectedAggregators, request.signal)
  },
  {
    query: querySwapSchema,
  },
)
