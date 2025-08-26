import type { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'
import {
  type AggregatorConnector,
  type AggregatorId,
  isSuccessfulQuote,
  type SuccessfulQuote,
  type SwapQuoteParams,
} from './types'

export interface QuoteFetchParams extends Omit<SwapQuoteParams, 'to'> {
  to?: Address
  oogaBoogaConnector: AggregatorConnector
  validConnectors: AggregatorConnector[]
  prefetchOogaBoogaQuote: boolean
  shouldRejectAfterDelay: boolean
  internalHealthCheckScriptDelay?: number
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
    internalHealthCheckScriptDelay?: number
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
      validConnectors,
      prefetchOogaBoogaQuote,
      shouldRejectAfterDelay,
      internalHealthCheckScriptDelay,
    } = params

    if (!oogaBoogaConnector) {
      throw new Error('OogaBooga connector not found')
    }
    // First, await oogaBooga quote if needed
    const oogaBoogaQuote = prefetchOogaBoogaQuote
      ? oogaBoogaConnector.getSwapQuote({
          tokenIn,
          tokenOut,
          amount,
          to: this.getRecipientAddress('oogaBooga', to),
          maxSlippage,
        })
      : null

    const connectorsWithoutOogaBooga = validConnectors.filter(
      (connector) => connector.name !== 'oogaBooga',
    )

    const otherAggregatorPromises = connectorsWithoutOogaBooga.map(
      async (connector) =>
        connector.getSwapQuote({
          tokenIn,
          tokenOut,
          amount,
          to: this.getRecipientAddress(connector.name, to),
          maxSlippage,
        }),
    )

    const rejectAfterDelay = (ms: number): Promise<never> =>
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('timeout')), ms)
      })

    const oogaQuoteResult = oogaBoogaQuote ? await oogaBoogaQuote : null

    const delay = internalHealthCheckScriptDelay ?? 500

    const results = await Promise.allSettled(
      otherAggregatorPromises.map((promise) =>
        shouldRejectAfterDelay
          ? Promise.race([promise, rejectAfterDelay(delay)])
          : promise,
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

    return allQuoteResults
      .filter(isSuccessfulQuote)
      .map((quoteResult) => quoteResult[1])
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
