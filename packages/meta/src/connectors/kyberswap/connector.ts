import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph/chain'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, KYBERSWAP_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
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
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const routeQueryParams = new URLSearchParams({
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
      new Request(`${this.baseUrl}/routes?${routeQueryParams}`, {
        headers: {
          Accept: 'application/json',
          'x-client-id': 'oogabooga0608',
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT, // Use half the timeout for quote requests
    )

    if (err || res.code !== 0 || !res.data) {
      if (err && 'code' in err) {
        if (err.code === 4011) {
          logger.info(`[${this.name}] token not found`, {
            tokenIn,
            tokenOut,
          })
          return safeError(err)
        }
      }
      logger.error(`[${this.name}]: Error fetching quote`, err, {
        tokenIn,
        tokenOut,
        amount,
      })
      return safeError(err || new Error('KyberSwap quote request failed'))
    }

    const { routeSummary } = res.data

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
      timeout ?? DEFAULT_TIMEOUT / 2, // Use half the timeout for swap requests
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
          routeSummary: routeSummary,
          slippageTolerance: maxSlippage * 10000, // Convert to basis points
          recipient: OB_EXECUTOR_ADDRESS[this.chainId],
        }),
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT / 2, // Use half the timeout for build requests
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

    const buildData = buildRes.data

    return safeResult({
      status: 'Success',
      amountIn: BigInt(buildData.amountIn),
      amountOut: BigInt(buildData.amountOut),
      fee: 0n,
      value: buildData.transactionValue,
      internalData: {
        internalRouterAddr: buildData.routerAddress,
        internalCalldata: buildData.data,
      },
      aggregator: this.name,
    })
  }
}
