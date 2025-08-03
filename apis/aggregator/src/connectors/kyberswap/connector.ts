import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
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
      tokenIn,
      tokenOut,
      amountIn: amount.toString(),
    })

    const [err, res] = await reliableFetchJson(
      kyberSwapRoutesResponseSchema,
      new Request(`${this.baseUrl}/routes?${queryParams}`, {
        headers: {
          Accept: 'application/json',
        },
      }),
    )

    if (err || res.code !== 0 || !res.data) {
      const result = `[${this.name}]: Quote request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
      })
      return safeError(err || new Error('KyberSwap quote request failed'))
    }

    const routeRes = res as KyberSwapRoutesResponse
    const { routeSummary } = routeRes.data

    return safeResult({
      status: 'Success',
      amountIn: BigInt(routeSummary.amountIn),
      amountOut: BigInt(routeSummary.amountOut),
      priceImpact: 0, // Not provided in routes endpoint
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
      tokenIn,
      tokenOut,
      amountIn: amount.toString(),
    })

    const [timeoutErr, fetchRes] = await safeTimeoutPromise(
      reliableFetchJson(
        kyberSwapRoutesResponseSchema,
        new Request(`${this.baseUrl}/routes?${queryParams}`, {
          headers: {
            Accept: 'application/json',
          },
        }),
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

    const [routeErr, routeRes] = fetchRes

    if (routeErr || routeRes.code !== 0 || !routeRes.data) {
      const result = `[${this.name}]: Route request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
        error: routeErr,
      })
      return safeError(routeErr || new Error('KyberSwap route request failed'))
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
          routeSummary: routeRes.data.routeSummary,
          slippageTolerance: maxSlippage * 10000, // Convert to basis points
          recipient: to,
        }),
      }),
    )

    if (buildErr || buildRes.code !== 0 || !buildRes.data) {
      const result = `[${this.name}]: Swap build request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(buildErr || new Error('KyberSwap build request failed'))
    }

    const { routeSummary } = routeRes.data
    const buildData = buildRes.data

    return safeResult({
      status: 'Success',
      amountIn: BigInt(buildData.amountIn),
      amountOut: BigInt(buildData.amountOut),
      priceImpact: 0, // Not provided in API responses
      fee: 0n,
      gas: BigInt(buildData.gas),
      route: routeSummary.route,
      routerAddr: buildData.routerAddress,
      calldata: buildData.data,
      hasExecutionArgs: !!(buildData.routerAddress && buildData.data),
      aggregator: this.name,
    })
  }
}
