import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { DEFAULT_TIMEOUT } from '../../config'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import {
  type OpenOceanSupportedChainId,
  openOceanQuoteResponseSchema,
} from './types'

export class OpenOceanConnector implements AggregatorConnector {
  name = 'openOcean' as const
  private readonly baseUrl = 'https://open-api.openocean.finance/v4'

  constructor(readonly chain: OpenOceanSupportedChainId) {}

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    // If 'to' param is provided, call swap endpoint; otherwise call quote endpoint
    if (params.to) {
      return this.getSwap(params)
    }
    return this.getQuote(params)
  }

  private async getQuote(
    params: SwapQuoteParams,
  ): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, maxSlippage } = params
    const queryParams = new URLSearchParams({
      inTokenAddress: tokenIn,
      outTokenAddress: tokenOut,
      amount: amount.toString(),
      slippage: (maxSlippage * 100).toString(),
      gasPrice: '5',
    })

    const [err, res] = await reliableFetchJson(
      openOceanQuoteResponseSchema,
      new Request(`${this.baseUrl}/${this.chain}/quote?${queryParams}`),
    )

    if (err || res.code !== 200 || !res.data) {
      const result = `[${this.name}]: Quote request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
      })
      return safeError(err || new Error('OpenOcean quote request failed'))
    }

    const priceImpact = Number.parseFloat(res.data.price_impact) / 100

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.data.inAmount),
      amountOut: BigInt(res.data.outAmount),
      priceImpact,
      fee: 0n,
      gas: BigInt(res.data.estimatedGas),
      route: res.data.path,
      aggregator: this.name,
    })
  }

  private async getSwap(
    params: SwapQuoteParams,
  ): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params
    const queryParams = new URLSearchParams({
      inTokenAddress: tokenIn,
      outTokenAddress: tokenOut,
      amount: amount.toString(),
      slippage: (maxSlippage * 100).toString(),
      gasPrice: '5', // todo add call to gas price API
      account: to!,
    })

    const [timeoutErr, fetchRes] = await safeTimeoutPromise(
      reliableFetchJson(
        openOceanQuoteResponseSchema,
        new Request(`${this.baseUrl}/${this.chain}/swap?${queryParams}`),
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
    if (err || res.code !== 200 || !res.data) {
      const result = `[${this.name}]: Swap request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(err || new Error('OpenOcean swap request failed'))
    }

    const priceImpact = Number.parseFloat(res.data.price_impact) / 100

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.data.inAmount),
      amountOut: BigInt(res.data.outAmount),
      priceImpact,
      fee: 0n,
      gas: BigInt(res.data.estimatedGas),
      route: res.data.path,
      routerAddr: res.data.to,
      calldata: res.data.data,
      aggregator: this.name,
    })
  }
}
