import {
  BigIntMath,
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '@oogabooga/meta/types'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, EISEN_BASE_URL } from '../../constants'
import {
  type EisenSupportedChainId,
  eisenQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class EisenConnector implements AggregatorConnector {
  name = 'eisen' as const
  private readonly apiKey: string
  private readonly chainId: EisenSupportedChainId

  constructor(chainId: EisenSupportedChainId, apiKey: string) {
    this.chainId = chainId
    this.apiKey = apiKey
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const queryParams = new URLSearchParams({
      fromAddress: to || zeroAddress,
      fromChain: this.chainId.toString(),
      toChain: this.chainId.toString(),
      fromToken: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      toToken: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      fromAmount: amount.toString(),
      order: 'CHEAPEST',
      integrator: 'oogabooga',
      slippage: (maxSlippage / 100).toString(),
    })

    if (to) {
      queryParams.set('toAddress', to)
    }

    const requestUrl = `${EISEN_BASE_URL}/public/v1/quote?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      eisenQuoteResponseSchema,
      new Request(requestUrl, {
        headers: {
          'X-EISEN-KEY': this.apiKey,
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (error) {
      return safeError(error)
    }

    const { result } = res

    // Calculate total fee from fee costs
    const feeCosts =
      result.estimate.feeCosts?.map((feeCost) => feeCost.amount) ?? []
    const totalFee = BigIntMath.sum(feeCosts)

    return safeResult({
      status: 'Success',
      amountIn: result.estimate.fromAmount,
      amountOut: result.estimate.toAmount,
      fee: totalFee,
      internalData: {
        internalRouterAddr: result.transactionRequest.to,
        internalCalldata: result.transactionRequest.data,
      },
      value: result.transactionRequest.value,
      aggregator: this.name,
    })
  }
}
