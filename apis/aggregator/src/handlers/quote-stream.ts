import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { CHAIN_ID, GAS_MARGIN, GAS_TXN_CAP, OOGA_DEPLOYER } from '../config'
import {
  getConnector,
  type SimulatedQuote,
  type SwapQuoteResponse,
} from '../connectors'
import { applyGasMargin } from '../services/gas'
import { simulateQuoteWithOutput } from '../services/quote-simulator'
import {
  AGGREGATORS_BY_CHAIN,
  type AggregatorId,
  type QuerySwapParams,
  querySwapSchema,
} from '../types'
import {
  calculatePriceImpact,
  type WrappedQuote,
  wrapQuoteCalldata,
} from '../utils'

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
  const connector = getConnector(CHAIN_ID, aggregatorId)

  if (!connector) {
    logger.warning(`Connector not found for ${aggregatorId}`)
    return createErrorEvent(aggregatorId, 'Connector not found')
  }

  const [error, quote] = await connector.getSwapQuote({
    ...params,
    to:
      connector.name === 'oogaBooga'
        ? (params.to ?? OOGA_DEPLOYER) // this is an address we control, in case some user funds get stuck
        : OB_EXECUTOR_ADDRESS[CHAIN_ID],
  })

  if (error) {
    return createErrorEvent(aggregatorId, 'Failed to fetch quote')
  }

  return await createQuoteEvent(aggregatorId, quote, params)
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
    const wrappedQuote: WrappedQuote = wrapQuoteCalldata({
      amountIn: params.amount,
      quote,
      tokenIn: params.tokenIn,
      tokenOut: params.tokenOut,
      to: params.to ?? OOGA_DEPLOYER,
      maxSlippage: params.maxSlippage,
      competitorOneQuote: 0n,
      competitorTwoQuote: 0n,
    })

    const [simulationError, simulationResult] = await simulateQuoteWithOutput(
      wrappedQuote,
      params.tokenIn,
      params.tokenOut,
      params.amount,
    )

    if (simulationError) {
      logger.warning(`Quote filtered out due to failed simulation`, {
        aggregator,
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        amount: params.amount.toString(),
        error: simulationError.message,
        calldata: wrappedQuote.calldata,
        routerAddr: wrappedQuote.routerAddr,
      })
      return createErrorEvent(
        aggregator,
        `Quote simulation failed: ${simulationError.message}`,
      )
    }

    const simulatedQuote = {
      ...wrappedQuote,
      gas: applyGasMargin(
        simulationResult.gasEstimate,
        GAS_MARGIN,
        GAS_TXN_CAP,
      ),
      simulationAmountOut: simulationResult.outputAmount,
    } satisfies SimulatedQuote

    const priceImpact = await calculatePriceImpact(
      simulatedQuote,
      params.tokenIn,
      params.tokenOut,
    )

    const quoteWithPriceImpact = priceImpact
      ? { ...simulatedQuote, priceImpact }
      : simulatedQuote

    if (!params.to) {
      // Filter out internalRouterAddr and internalCalldata when "to" is not provided
      const {
        routerAddr: ___,
        calldata: ____,
        ...filteredQuote
      } = quoteWithPriceImpact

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
      quote: quoteWithPriceImpact,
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
