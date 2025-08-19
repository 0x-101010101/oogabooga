import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { type Address, isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT } from '../../config'
import { BEBOP_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import {
  type BebopSupportedChainId,
  bebopQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class BebopConnector implements AggregatorConnector {
  name = 'bebop' as const

  constructor(readonly chain: BebopSupportedChainId) {}

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, maxSlippage, to } = params
    const takerAddress = to

    const queryParams = new URLSearchParams({
      sell_tokens: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      buy_tokens: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      sell_amounts: amount.toString(),
      taker_address: takerAddress,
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
      DEFAULT_TIMEOUT,
    )

    if (error) {
      return safeError(error)
    }

    if (res.status !== 'SIG_SUCCESS') {
      return safeError(new Error(res.status))
    }

    // Extract the first buy token amount
    const buyTokenAddresses: Address[] = Object.keys(res.buyTokens) as Address[]
    if (buyTokenAddresses.length === 0) {
      return safeError(new Error('No buy tokens found in response'))
    }

    const buyTokenAddress = buyTokenAddresses[0]
    const buyToken = res.buyTokens[buyTokenAddress]
    const sellToken =
      res.sellTokens[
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
        internalRouterAddr: res.tx.to,
        internalCalldata: res.tx.data,
      },
      value: res.tx.value,
      aggregator: this.name,
    })
  }
}
