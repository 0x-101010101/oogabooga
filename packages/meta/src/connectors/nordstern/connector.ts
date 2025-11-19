import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, NORDSTERN_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
  NATIVE_TOKEN_ADDRESS,
  type NordsternSupportedChainId,
  nordsternQuoteResponseSchema,
} from './types'

export class NordsternConnector implements AggregatorConnector {
  name = 'nordstern' as const
  constructor(private readonly chainId: NordsternSupportedChainId) {}

  private get baseUrl() {
    return `${NORDSTERN_BASE_URL}/aggregator/${this.chainId}`
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const queryParams = new URLSearchParams({
      src: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS[this.chainId]
        : tokenIn,
      dst: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS[this.chainId]
        : tokenOut,
      amount: amount.toString(),
      from: to,
      slippage: (maxSlippage * 100).toString(),
    })

    const requestUrl = `${this.baseUrl}?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [err, res] = await reliableFetchJson(
      nordsternQuoteResponseSchema,
      new Request(requestUrl, {
        headers: {
          Accept: 'application/json',
          Referer: 'oogaBooga',
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (err) {
      logger.error(`[${this.name}]: Error fetching quote`, err, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(err)
    }

    return safeResult({
      status: 'Success',
      amountIn: res.fromAmount,
      amountOut: res.toAmount,
      fee: 0n,
      value: res.tx.value,
      internalData: {
        internalRouterAddr: res.tx.to,
        internalCalldata: res.tx.data,
      },
      aggregator: this.name,
    })
  }
}
