import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'
import type {
  AggregatorConnector,
  AggregatorId,
  SuccessfulQuote,
  SwapQuoteParams,
} from './types'

export interface QuoteFetchParams extends Omit<SwapQuoteParams, 'to'> {
  to?: Address
  oogaBoogaConnector: AggregatorConnector
  alwaysIncludeOogaBooga: boolean
  connectors: AggregatorConnector[]
  internalHealthCheckScriptDelay?: number
  timeout?: number
}

export interface SingleQuoteFetchParams extends Omit<SwapQuoteParams, 'to'> {
  to?: Address
  aggregatorConnector: AggregatorConnector
  timeout?: number
}

/**
 * Service responsible for fetching quotes from multiple aggregators
 */
export class QuoteFetcher {
  private readonly oogaDeployer: Address
  private readonly obExecutorAddress: Address

  constructor(options: {
    chainId: ChainId
    oogaDeployer: Address
    obExecutorAddress: Address
  }) {
    this.oogaDeployer = options.oogaDeployer
    this.obExecutorAddress = options.obExecutorAddress
  }

  async fetchQuotes(params: QuoteFetchParams): Promise<SuccessfulQuote[]> {
    const {
      tokenIn,
      tokenOut,
      amount,
      to,
      maxSlippage,
      oogaBoogaConnector,
      alwaysIncludeOogaBooga,
      connectors,
      internalHealthCheckScriptDelay,
      timeout,
      referralCode,
    } = params

    // First, await oogaBooga quote if needed
    const oogaBoogaQuote = alwaysIncludeOogaBooga
      ? oogaBoogaConnector.getSwapQuote({
          tokenIn,
          tokenOut,
          amount,
          to: this.getRecipientAddress('oogaBooga', to),
          maxSlippage,
          timeout,
          referralCode,
        })
      : null

    const otherAggregatorPromises = connectors.map(async (connector) =>
      connector.getSwapQuote({
        tokenIn,
        tokenOut,
        amount,
        to: this.getRecipientAddress(connector.name, to),
        maxSlippage,
        timeout,
        referralCode,
      }),
    )

    const rejectAfterDelay = (ms: number): Promise<never> =>
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('timeout')), ms)
      })

    const oogaQuoteResult = alwaysIncludeOogaBooga ? await oogaBoogaQuote : null

    const delay = internalHealthCheckScriptDelay ?? 500

    const results = await Promise.allSettled(
      otherAggregatorPromises.map((promise) =>
        Promise.race([promise, rejectAfterDelay(delay)]),
      ),
    )

    const otherQuotes = results
      .filter((result) => result && result.status === 'fulfilled')
      .map((result) => result.value)

    // Conditionally include oogaBooga quote based on prefetchOogaBoogaQuote
    const allQuoteResults = [
      ...(oogaQuoteResult ? [oogaQuoteResult] : []),
      ...otherQuotes,
    ]

    const successfulQuotes: SuccessfulQuote[] = []
    const errors: Error[] = []
    for (const [error, quote] of allQuoteResults) {
      if (error) {
        if (error.message === 'Skip') {
          continue
        }
        errors.push(error)
      } else {
        successfulQuotes.push(quote)
      }
    }

    if (errors.length > 0) {
      logger.info('Errors fetching quotes:', {
        errors: errors.map((error) =>
          JSON.stringify({
            message: error.message,
            stack: error.stack,
            name: error.name,
          }),
        ),
        tokenIn,
        tokenOut,
        amount,
        to,
      })
    }

    return successfulQuotes
  }

  async fetchSingleQuote(
    params: SingleQuoteFetchParams,
  ): Promise<SuccessfulQuote | null> {
    const {
      tokenIn,
      tokenOut,
      amount,
      to,
      maxSlippage,
      aggregatorConnector,
      timeout,
      referralCode,
    } = params

    const [error, quote] = await aggregatorConnector.getSwapQuote({
      tokenIn,
      tokenOut,
      amount,
      to: this.getRecipientAddress(aggregatorConnector.name, to),
      maxSlippage,
      timeout,
      referralCode,
    })

    if (error) {
      return null
    }

    return quote
  }

  private getRecipientAddress(
    connectorName: AggregatorId,
    to?: Address,
  ): Address {
    if (connectorName === 'oogaBooga') {
      return to ?? this.oogaDeployer
    }
    return this.obExecutorAddress
  }
}
