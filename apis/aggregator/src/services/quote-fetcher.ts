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
}

/**
 * Service responsible for fetching quotes from multiple aggregators
 */
export class QuoteFetcher {
  async fetchQuotes(params: QuoteFetchParams): Promise<SuccessfulQuote[]> {
    const { aggregators, tokenIn, tokenOut, amount, to, maxSlippage } = params

    const selectedAggregators = aggregators || AGGREGATORS_BY_CHAIN[CHAIN_ID]
    const oogaBoogaConnector = getConnector(CHAIN_ID, 'oogaBooga')
    if (!oogaBoogaConnector) {
      throw new Error('OogaBooga connector not found')
    }
    const oogaBoogaQuotePromise = oogaBoogaConnector.getSwapQuote({
      tokenIn,
      tokenOut,
      amount,
      to: this.getRecipientAddress('oogaBooga', to),
      maxSlippage,
    })

    const otherAggregatorPromises = this.getValidConnectors(
      selectedAggregators.filter((aggregator) => aggregator !== 'oogaBooga'),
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

    const oogaBoogaQuote = await oogaBoogaQuotePromise

    const results = await Promise.allSettled(
      otherAggregatorPromises.map((promise) =>
        Promise.race([promise, rejectAfterDelay(500)]),
      ),
    )

    const allQuotes = [
      oogaBoogaQuote,
      ...results
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value),
    ]

    logger.debug('Quote results length', allQuotes.length)

    return allQuotes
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
