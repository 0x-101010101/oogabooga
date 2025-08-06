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
    // If 'to' param is provided, call swap endpoint; otherwise call quote endpoint
    if (params.to) {
      return this.getSwap(params)
    }
    return this.getQuote(params)
  }

  private async callBebopAPI(
    params: SwapQuoteParams,
    isSwap: boolean,
  ): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, maxSlippage, to } = params
    const takerAddress = isSwap ? to! : zeroAddress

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
    const operation = isSwap ? 'swap' : 'quote'
    logger.debug(`[${this.name}]: Making ${operation} request to ${requestUrl}`)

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
      const result = `[${this.name}]: Error fetching ${operation}`
      logger.error(result, error, {
        tokenIn,
        tokenOut,
        amount,
        to: takerAddress,
        error,
      })
      return safeError(error)
    }

    if (res.status !== 'SIG_SUCCESS') {
      const result = `[${this.name}]: ${operation} request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to: takerAddress,
        status: res.status,
      })
      return safeError(new Error(result))
    }

    // Extract the first buy token amount
    const buyTokenAddresses: Address[] = Object.keys(res.buyTokens) as Address[]
    if (buyTokenAddresses.length === 0) {
      const result = `[${this.name}]: No buy tokens found in response`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to: takerAddress,
      })
      return safeError(new Error(result))
    }

    const buyTokenAddress = buyTokenAddresses[0]
    const buyToken = res.buyTokens[buyTokenAddress]
    const sellToken =
      res.sellTokens[
        isAddressEqual(tokenIn, zeroAddress) ? NATIVE_TOKEN_ADDRESS : tokenIn
      ]

    if (!buyToken) {
      const result = `[${this.name}]: Buy token not found in response`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to: takerAddress,
      })
      return safeError(new Error(result))
    }

    if (!sellToken) {
      const result = `[${this.name}]: Sell token not found in response`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to: takerAddress,
      })
      return safeError(new Error(result))
    }

    if (isSwap) {
      logger.debug(`[${this.name}]: calldata: ${res.tx.data}`)
      logger.debug(`[${this.name}]: router: ${res.tx.to}`)
    }

    return safeResult({
      status: 'Success',
      amountIn: sellToken.amount,
      amountOut: buyToken.amount,
      priceImpact: Math.abs(res.priceImpact),
      fee: 0n,
      gas: res.tx.gas,
      route: res.makers,
      routerAddr: res.tx.to,
      calldata: res.tx.data,
      value: res.tx.value,
      hasExecutionArgs: !!(res.tx.to && res.tx.data),
      aggregator: this.name,
    })
  }

  private async getQuote(
    params: SwapQuoteParams,
  ): SafePromise<SwapQuoteResponse> {
    return this.callBebopAPI(params, false)
  }

  private async getSwap(
    params: SwapQuoteParams,
  ): SafePromise<SwapQuoteResponse> {
    return this.callBebopAPI(params, true)
  }
}
