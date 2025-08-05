import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { formatUnits } from 'viem'
import { DEFAULT_TIMEOUT, GAS_API_URL } from '../../config'
import { OPEN_OCEAN_BASE_URL } from '../../constants'
import tokenDecimalsCache from '../../services/token-decimals-cache'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import {
  GAS_FETCH_TIMEOUT,
  type GasAPIClient,
  getGasAPIClient,
  type OpenOceanSupportedChainId,
  openOceanQuoteResponseSchema,
} from './types'

export class OpenOceanConnector implements AggregatorConnector {
  name = 'openOcean' as const

  gasAPIClient: GasAPIClient
  constructor(readonly chain: OpenOceanSupportedChainId) {
    this.gasAPIClient = getGasAPIClient(GAS_API_URL)
  }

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

    const tokenInDecimals = await tokenDecimalsCache.getDecimals(tokenIn)

    if (tokenInDecimals === null) {
      const msg = `Failed to get decimals for token: ${tokenIn}`
      logger.error(msg, null, {
        tokenIn,
      })
      return safeError(new Error(msg))
    }
    const [errGas, respGas] = await safeTimeoutPromise(
      this.gasAPIClient.gas['gas-price'].get({
        query: {
          chainId: this.chain,
        },
      }),
      GAS_FETCH_TIMEOUT,
    )

    if (errGas || respGas.error) {
      logger.error(
        `[${this.name}]: Failed to fetch gas price`,
        errGas || new Error(respGas.error?.value),
        {
          chainId: this.chain,
        },
      )

      return safeError(errGas || new Error(respGas.error?.value))
    }

    const queryParams = new URLSearchParams({
      inTokenAddress: tokenIn,
      outTokenAddress: tokenOut,
      amount: formatUnits(amount, tokenInDecimals),
      slippage: (maxSlippage * 100).toString(),
      gasPrice: respGas.data.gasPrice.toString(),
    })

    const requestUrl = `${OPEN_OCEAN_BASE_URL}/${this.chain}/quote?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [err, res] = await reliableFetchJson(
      openOceanQuoteResponseSchema,
      new Request(requestUrl),
      undefined,
      DEFAULT_TIMEOUT,
    )

    if (err || res.code !== 200 || !res.data) {
      const result = `[${this.name}]: Quote request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        error: err,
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
    const tokenInDecimals = await tokenDecimalsCache.getDecimals(tokenIn)

    if (tokenInDecimals === null) {
      const msg = `Failed to get decimals for token: ${tokenIn}`
      logger.error(msg, null, {
        tokenIn,
      })
      return safeError(new Error(msg))
    }

    const [errGas, respGas] = await safeTimeoutPromise(
      this.gasAPIClient.gas['gas-price'].get({
        query: {
          chainId: this.chain,
        },
      }),
      GAS_FETCH_TIMEOUT,
    )

    if (errGas || respGas.error) {
      logger.error(
        `[${this.name}]: Failed to fetch gas price`,
        errGas || new Error(respGas.error?.value),
        {
          chainId: this.chain,
        },
      )

      return safeError(errGas || new Error(respGas.error?.value))
    }

    const queryParams = new URLSearchParams({
      inTokenAddress: tokenIn,
      outTokenAddress: tokenOut,
      amount: formatUnits(amount, tokenInDecimals),
      slippage: (maxSlippage * 100).toString(),
      gasPrice: respGas.data.gasPrice.toString(),
      account: OB_EXECUTOR_ADDRESS[this.chain], // to is guaranteed to be non-null here, as we have a check in the getSwapQuote function
    })

    const requestUrl = `${OPEN_OCEAN_BASE_URL}/${this.chain}/swap?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [err, res] = await reliableFetchJson(
      openOceanQuoteResponseSchema,
      new Request(requestUrl),
      undefined,
      DEFAULT_TIMEOUT,
    )

    if (err || res.code !== 200 || !res.data) {
      const result = `[${this.name}]: Swap request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
        error: err,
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
      value: res.data.value,
      route: res.data.path,
      routerAddr: res.data.to,
      calldata: res.data.data,
      hasExecutionArgs: !!(res.data.to && res.data.data),
      aggregator: this.name,
    })
  }
}
