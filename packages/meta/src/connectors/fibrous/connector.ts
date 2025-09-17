import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph/chain'
import { encodeFunctionData, isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, FIBROUS_BASE_URL } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import { fibrousRouterAbi } from './router.abi'
import {
  FIBROUS_ROUTER,
  type FibrousSupportedChainId,
  fibrousCalldataResponseSchema,
  fibrousQuoteResponseSchema,
} from './types'
export class FibrousConnector implements AggregatorConnector {
  name = 'fibrous' as const

  constructor(
    private readonly chainId: FibrousSupportedChainId,
    readonly apiKey: string,
  ) {}

  private get baseUrl() {
    let chainPath
    if (this.chainId === ChainId.HYPER_EVM) {
      chainPath = 'hyperevm'
    }
    return `${FIBROUS_BASE_URL}/${chainPath}`
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    // Prepare common query parameters
    const commonParams = {
      amount: amount.toString(),
      tokenInAddress: tokenIn,
      tokenOutAddress: tokenOut,
    }

    // Prepare route query parameters
    const routeQueryParams = new URLSearchParams(commonParams)

    // Prepare calldata query parameters
    const calldataQueryParams = new URLSearchParams({
      ...commonParams,
      slippage: (maxSlippage * 100).toString(), // Convert to percentage
      destination: to,
    })

    logger.debug('[Fibrous] Making request to route', {
      url: `${this.baseUrl}/route?${routeQueryParams}`,
    })

    const routePromise = reliableFetchJson(
      fibrousQuoteResponseSchema,
      new Request(`${this.baseUrl}/route?${routeQueryParams}`, {
        headers: {
          Accept: '*/*',
          'x-api-key': this.apiKey,
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    logger.debug('[Fibrous] Making request to calldata', {
      url: `${this.baseUrl}/calldata?${calldataQueryParams}`,
    })

    const calldataPromise = reliableFetchJson(
      fibrousCalldataResponseSchema,
      new Request(`${this.baseUrl}/calldata?${calldataQueryParams}`, {
        headers: {
          Origin: 'application/javascript',
          'x-api-key': this.apiKey,
        },
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    const [err, routeRes] = await routePromise

    if (err || !routeRes.success) {
      return safeError(
        new Error(
          `Fibrous route request failed, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amount: ${amount}, to: ${to}, reason: ${err}`,
        ),
      )
    }

    const [calldataErr, calldataRes] = await calldataPromise

    if (calldataErr) {
      try {
        const error = JSON.parse(calldataErr.message)
        return safeError(
          new Error(
            `Fibrous calldata request failed, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amount: ${amount}, to: ${to}, reason: ${error}`,
          ),
        )
      } catch {
        return safeError(
          new Error(
            `Fibrous calldata request failed, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amount: ${amount}, to: ${to}`,
          ),
        )
      }
    }
    if (!calldataRes || !calldataRes.route.success) {
      return safeError(
        new Error(
          `Fibrous calldata no response or success, tokenIn: ${tokenIn}, tokenOut: ${tokenOut}, amount: ${amount}, to: ${to}, calldataRes: ${calldataRes}`,
        ),
      )
    }

    const encodedCalldata = encodeFunctionData({
      abi: fibrousRouterAbi,
      functionName: 'swap',
      args: [calldataRes.calldata.route, calldataRes.calldata.swap_parameters],
    })

    const value = isAddressEqual(tokenIn, zeroAddress) ? amount : 0n

    return safeResult({
      status: 'Success',
      amountIn: BigInt(calldataRes.route.inputAmount),
      amountOut: BigInt(calldataRes.route.outputAmount),
      fee: 0n,
      value,
      internalData: {
        internalRouterAddr: FIBROUS_ROUTER[this.chainId],
        internalCalldata: encodedCalldata,
      },
      aggregator: this.name,
    })
  }
}
