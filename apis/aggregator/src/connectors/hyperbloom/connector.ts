import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT } from '../../config'
import { HYPERBLOOM_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { hyperBloomQuoteResponseSchema, NATIVE_TOKEN_ADDRESS } from './types'

export class HyperbloomConnector implements AggregatorConnector {
  name = 'hyperBloom' as const
  private readonly apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params

    const queryParams = new URLSearchParams({
      sellToken: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      buyToken: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      sellAmount: amount.toString(),
      slippagePercentage: (maxSlippage * 100).toString(),
    })

    const requestUrl = `${HYPERBLOOM_BASE_URL}/swap/v1/quote?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      hyperBloomQuoteResponseSchema,
      new Request(requestUrl, {
        headers: {
          'api-key': this.apiKey,
        },
      }),
      undefined,
      DEFAULT_TIMEOUT,
    )

    if (error) {
      logger.error(`[${this.name}]: Error fetching quote`, error, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(error)
    }

    const priceImpact = Number.parseFloat(res.estimatedPriceImpact)

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.sellAmount),
      amountOut: BigInt(res.buyAmount),
      priceImpact,
      fee: 0n,
      gas: BigInt(res.gas),
      value: res.value,
      route: res.sources,
      routerAddr: res.to,
      calldata: res.data,
      hasExecutionArgs: !!(res.to && res.data),
      aggregator: this.name,
    })
  }
}
