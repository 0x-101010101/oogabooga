import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT } from '../../config'
import { KYBERSWAP_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import {
  type KyberSwapRoutesResponse,
  type KyberSwapSupportedChainId,
  kyberSwapBuildResponseSchema,
  kyberSwapRoutesResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class KyberSwapConnector implements AggregatorConnector {
  name = 'kyberSwap' as const
  constructor(private readonly chainId: KyberSwapSupportedChainId) {}

  private get baseUrl() {
    let chainPath
    if (this.chainId === ChainId.HYPER_EVM) {
      chainPath = 'hyperevm'
    }
    return `${KYBERSWAP_BASE_URL}/${chainPath}/api/v1`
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
    const { tokenIn, tokenOut, amount } = params
    const queryParams = new URLSearchParams({
      tokenIn: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      tokenOut: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      amountIn: amount.toString(),
    })

    const [err, res] = await reliableFetchJson(
      kyberSwapRoutesResponseSchema,
      new Request(`${this.baseUrl}/routes?${queryParams}`, {
        headers: {
          Accept: 'application/json',
          'x-client-id': 'oogabooga0608',
        },
      }),
      undefined,
      DEFAULT_TIMEOUT, // Use half the timeout for quote requests
    )

    if (err || res.code !== 0 || !res.data) {
      const result = `[${this.name}]: Quote request failed`
      logger.error(result, err, {
        tokenIn,
        tokenOut,
        amount,
      })
      return safeError(err || new Error('KyberSwap quote request failed'))
    }

    const routeRes = res as KyberSwapRoutesResponse
    const { routeSummary } = routeRes.data

    const amountInUsd = Number(routeSummary.amountInUsd)
    const amountOutUsd = Number(routeSummary.amountOutUsd)

    const priceImpact = (amountOutUsd - amountInUsd) / amountInUsd

    return safeResult({
      status: 'Success',
      amountIn: BigInt(routeSummary.amountIn),
      amountOut: BigInt(routeSummary.amountOut),
      priceImpact,
      value: routeSummary.value,
      fee: 0n,
      gas: BigInt(routeSummary.gas),
      route: routeSummary.route,
      aggregator: this.name,
    })
  }

  private async getSwap(
    params: SwapQuoteParams,
  ): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params

    // First get the route summary
    const queryParams = new URLSearchParams({
      tokenIn: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      tokenOut: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      amountIn: amount.toString(),
    })

    const [error, response] = await reliableFetchJson(
      kyberSwapRoutesResponseSchema,
      new Request(`${this.baseUrl}/routes?${queryParams}`, {
        headers: {
          Accept: 'application/json',
        },
      }),
      undefined,
      DEFAULT_TIMEOUT / 2, // Use half the timeout for swap requests
    )

    if (error || response.code !== 0 || !response.data) {
      const result = `[${this.name}]: Route request failed`
      logger.error(result, error, {
        tokenIn,
        tokenOut,
        amount,
        to,
        error: error || response,
      })
      return safeError(error || new Error('KyberSwap route request failed'))
    }

    // Build the swap transaction
    const [buildErr, buildRes] = await reliableFetchJson(
      kyberSwapBuildResponseSchema,
      new Request(`${this.baseUrl}/route/build`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          routeSummary: response.data.routeSummary,
          slippageTolerance: maxSlippage * 10000, // Convert to basis points
          recipient: OB_EXECUTOR_ADDRESS[this.chainId],
        }),
      }),
      undefined,
      DEFAULT_TIMEOUT / 2, // Use half the timeout for build requests
    )

    if (buildErr || buildRes.code !== 0 || !buildRes.data) {
      logger.error(`[${this.name}]: Swap build request failed`, buildErr, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(
        buildErr || new Error('KyberSwap swap build request failed'),
      )
    }

    const { routeSummary } = response.data
    const buildData = buildRes.data

    const amountInUsd = Number(routeSummary.amountInUsd)
    const amountOutUsd = Number(routeSummary.amountOutUsd)
    const priceImpact = (amountOutUsd - amountInUsd) / amountInUsd

    return safeResult({
      status: 'Success',
      amountIn: BigInt(buildData.amountIn),
      amountOut: BigInt(buildData.amountOut),
      priceImpact,
      fee: 0n,
      value: buildData.transactionValue,
      gas: BigInt(buildData.gas),
      route: routeSummary.route,
      routerAddr: buildData.routerAddress,
      calldata: buildData.data,
      hasExecutionArgs: !!(buildData.routerAddress && buildData.data),
      aggregator: this.name,
    })
  }
}
