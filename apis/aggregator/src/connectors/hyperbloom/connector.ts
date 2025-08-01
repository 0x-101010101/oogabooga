import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { DEFAULT_TIMEOUT } from '../../config'
import { HYPERBLOOM_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { hyperBloomQuoteResponseSchema } from './types'

export class HyperbloomConnector implements AggregatorConnector {
  name = 'hyperBloom' as const
  private readonly apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params

    const queryParams = new URLSearchParams({
      sellToken: tokenIn,
      buyToken: tokenOut,
      sellAmount: amount.toString(),
      slippagePercentage: (maxSlippage * 100).toString(),
    })

    if (params.to) {
      queryParams.append('takerAddress', params.to)
    }

    const requestUrl = `${HYPERBLOOM_BASE_URL}/swap/v1/quote?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [timeoutErr, fetchRes] = await safeTimeoutPromise(
      reliableFetchJson(
        hyperBloomQuoteResponseSchema,
        new Request(requestUrl, {
          headers: {
            'api-key': this.apiKey,
          },
        }),
      ),
      DEFAULT_TIMEOUT,
    )

    if (timeoutErr) {
      const result = `[${this.name}]: Swap request timed out`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(timeoutErr)
    }

    const [err, res] = fetchRes

    if (err) {
      const res = `[${this.name}]: Swap request timed out failure on internal router`
      logger.warning(res, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(err)
    }

    const priceImpact = Number.parseFloat(res.estimatedPriceImpact)

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.sellAmount),
      amountOut: BigInt(res.buyAmount),
      priceImpact,
      fee: 0n,
      gas: BigInt(res.gas),
      route: res.sources,
      routerAddr: res.to,
      calldata: res.data,
      hasExecutionArgs: !!(res.to && res.data),
      aggregator: this.name,
    })
  }
}
