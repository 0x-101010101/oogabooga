import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import type { Address } from 'viem'
import { CHAIN_ID, OOGA_DEPLOYER } from '../config'
import {
  getConnector,
  isSuccessfulQuote,
  type SuccessfulQuote,
  type SwapQuoteParams,
} from '../connectors'
import { AGGREGATORS_BY_CHAIN, type AggregatorId } from '../types'

export interface QuoteFetchParams extends Omit<SwapQuoteParams, 'to'> {
  to?: Address
  aggregators: AggregatorId[]
  prefetchOogaBoogaQuote: boolean
  shouldRejectAfterDelay: boolean
}

/**
 * Service responsible for fetching quotes from multiple aggregators
 */
export class QuoteFetcher {
  async fetchQuotes(params: QuoteFetchParams): Promise<SuccessfulQuote[]> {
    const {
      aggregators,
      tokenIn,
      tokenOut,
      amount,
      to,
      maxSlippage,
      prefetchOogaBoogaQuote,
      shouldRejectAfterDelay,
    } = params

    const selectedAggregators = aggregators || AGGREGATORS_BY_CHAIN[CHAIN_ID]
    const oogaBoogaConnector = getConnector(CHAIN_ID, 'oogaBooga')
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

    const nonPrefetchedAggregators = prefetchOogaBoogaQuote
      ? selectedAggregators.filter((aggregator) => aggregator !== 'oogaBooga')
      : selectedAggregators
    const otherAggregatorPromises = this.getValidConnectors(
      nonPrefetchedAggregators,
    ).map(async (connector) =>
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

    const results = await Promise.allSettled(
      otherAggregatorPromises.map((promise) =>
        shouldRejectAfterDelay
          ? Promise.race([promise, rejectAfterDelay(500)])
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

  private getValidConnectors(aggregatorNames: AggregatorId[]) {
    return aggregatorNames
      .map((aggregatorName) => {
        const connector = getConnector(CHAIN_ID, aggregatorName)
        if (!connector) {
          logger.warning(`Connector not found for ${aggregatorName}`)
        }
        return connector
      })
      .filter((connector) => !!connector)
  }

  private getRecipientAddress(
    connectorName: AggregatorId,
    to?: Address,
  ): Address {
    if (connectorName === 'oogaBooga') {
      return to ?? OOGA_DEPLOYER
    }
    return OB_EXECUTOR_ADDRESS[CHAIN_ID]
  }
}
