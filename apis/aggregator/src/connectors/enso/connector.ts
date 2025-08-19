import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT } from '../../config'
import { ENSO_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import {
  type EnsoSupportedChainId,
  ensoQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class EnsoConnector implements AggregatorConnector {
  name = 'enso' as const

  constructor(
    readonly chain: EnsoSupportedChainId,
    readonly apiKey: string,
  ) {}

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, maxSlippage, to } = params

    logger.debug(`[${this.name}]: slippage: ${(maxSlippage * 100).toString()}`)

    const queryParams = new URLSearchParams({
      chainId: this.chain.toString(),
      tokenIn: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      tokenOut: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      amountIn: amount.toString(),
      slippage: (maxSlippage * 100).toString(),
      ignoreAggregators: 'ooga-booga',
    })

    if (to) {
      queryParams.set('fromAddress', to)
      queryParams.set('refundReceiver', to)
    }

    const requestUrl = `${ENSO_BASE_URL}/api/v1/shortcuts/route?${queryParams}`
    logger.debug(`[${this.name}]: Making quote request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      ensoQuoteResponseSchema,
      new Request(requestUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
      }),
      undefined,
      DEFAULT_TIMEOUT,
    )

    if (error) {
      const result = `[${this.name}]: Error fetching quote`
      logger.error(result, error, {
        tokenIn,
        tokenOut,
        amount,
        error,
      })
      return safeError(error)
    }

    // Parse the response values
    const amountOut = BigInt(res.amountOut)
    const fee = res.feeAmount ? BigInt(res.feeAmount[0]) : 0n
    const value = res.tx.value ? BigInt(res.tx.value) : 0n

    return safeResult({
      status: 'Success',
      amountIn: amount,
      amountOut,
      fee,
      value,
      internalData: {
        internalRouterAddr: res.tx.to,
        internalCalldata: res.tx.data,
      },
      aggregator: this.name,
    })
  }
}
