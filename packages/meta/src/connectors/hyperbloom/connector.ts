import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, HYPERBLOOM_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import { hyperBloomQuoteResponseSchema, NATIVE_TOKEN_ADDRESS } from './types'

export class HyperbloomConnector implements AggregatorConnector {
  name = 'hyperBloom' as const
  private readonly apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const queryParams = new URLSearchParams({
      sellToken: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      buyToken: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      sellAmount: amount.toString(),
      slippagePercentage: maxSlippage.toString(),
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
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (error) {
      if ('code' in error) {
        switch (error.code) {
          case 429:
            // Don't push warnings on 429s. Hyperbloom expected to always get rate limited
            logger.info(`[${this.name}]: Rate limit exceeded`, error)
            return safeError(error)
          case 100:
            // Validation errors are fine to ignore
            logger.info(`[${this.name}]: Expected error`, error, {
              tokenIn,
              tokenOut,
              amount,
            })
            return safeError(error)
        }
      }
      logger.error(`[${this.name}]: Error fetching quote`, error, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(error)
    }

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.sellAmount),
      amountOut: BigInt(res.buyAmount),
      fee: 0n,
      value: res.value,
      internalData: {
        internalRouterAddr: res.to,
        internalCalldata: res.data,
      },
      aggregator: this.name,
    })
  }
}
