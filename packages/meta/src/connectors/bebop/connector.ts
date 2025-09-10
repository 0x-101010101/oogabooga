import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type Address, getAddress, isAddressEqual, zeroAddress } from 'viem'
import { BEBOP_BASE_URL, DEFAULT_TIMEOUT } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
  type BebopSuccessResponse,
  type BebopSupportedChainId,
  bebopQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class BebopConnector implements AggregatorConnector {
  name = 'bebop' as const

  constructor(readonly chain: BebopSupportedChainId) {}

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, maxSlippage, to, timeout } = params
    const takerAddress = to

    const queryParams = new URLSearchParams({
      sell_tokens: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : getAddress(tokenIn),
      buy_tokens: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : getAddress(tokenOut),
      sell_amounts: amount.toString(),
      taker_address: getAddress(takerAddress),
      approval_type: 'Standard',
      skip_validation: 'false',
      skip_taker_checks: 'true',
      gasless: 'false',
      expiry_type: 'standard',
      fee: '0',
      is_ui: 'false',
      slippage: (maxSlippage * 100).toString(),
      source: 'oogabooga',
    })

    const requestUrl = `${BEBOP_BASE_URL}/pmm/hyperevm/v3/quote?${queryParams}`
    logger.debug(`[${this.name}]: Making quote request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      bebopQuoteResponseSchema,
      new Request(requestUrl, {
        headers: {
          'source-auth': '8bba4df1-0bea-47ae-baff-fea517f57e16',
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (error) {
      return safeError(error)
    }

    const errorResponse = 'error' in res ? res.error : undefined
    if (errorResponse) {
      if (errorResponse.message.includes('Token not supported')) {
        return safeError(new Error('Skip'))
      }
      return safeError(new Error(errorResponse.message))
    }

    const successResponse =
      'tx' in res ? (res as BebopSuccessResponse) : undefined
    if (!successResponse) {
      return safeError(new Error('No success response found in response'))
    }

    // Extract the first buy token amount
    const buyTokenAddresses: Address[] = Object.keys(
      successResponse.buyTokens,
    ) as Address[]
    if (buyTokenAddresses.length === 0) {
      return safeError(new Error('No buy tokens found in response'))
    }

    const buyTokenAddress = buyTokenAddresses[0]
    const buyToken = successResponse.buyTokens[buyTokenAddress]
    const sellToken =
      successResponse.sellTokens[
        isAddressEqual(tokenIn, zeroAddress) ? NATIVE_TOKEN_ADDRESS : tokenIn
      ]

    if (!buyToken) {
      return safeError(new Error('Buy token not found in response'))
    }

    if (!sellToken) {
      return safeError(new Error('Sell token not found in response'))
    }

    return safeResult({
      status: 'Success',
      amountIn: sellToken.amount,
      amountOut: buyToken.amount,
      fee: 0n,
      internalData: {
        internalRouterAddr: successResponse.tx.to,
        internalCalldata: successResponse.tx.data,
      },
      value: successResponse.tx.value,
      aggregator: this.name,
    })
  }
}
