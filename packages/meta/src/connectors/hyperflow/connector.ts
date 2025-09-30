import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, HYPERFLOW_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import { hyperflowQuoteResponseSchema, NATIVE_TOKEN_ADDRESS } from './types'

export class HyperflowConnector implements AggregatorConnector {
  name = 'hyperflow' as const

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const queryParams = new URLSearchParams({
      slippage: (maxSlippage / 100).toString(),
      tokenIn: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      tokenOut: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      amountIn: amount.toString(),
      gasInclude: 'true',
      source: 'oogabooga',
      receiver: to,
    })

    const requestUrl = `${HYPERFLOW_BASE_URL}/v1/hyperevm/swap?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      hyperflowQuoteResponseSchema,
      new Request(requestUrl, {
        headers: {
          Accept: 'application/json',
          'x-api-key': 'oogabooga',
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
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

    const { quote, tx } = res

    return safeResult({
      status: 'Success',
      amountIn: BigInt(quote.amountIn),
      amountOut: BigInt(quote.amountOut),
      fee: 0n, // Hyperflow doesn't explicitly separate fees
      value: isAddressEqual(tokenIn, zeroAddress) ? amount : 0n,
      internalData: {
        internalRouterAddr: tx.router,
        internalCalldata: tx.data,
      },
      aggregator: this.name,
    })
  }
}
