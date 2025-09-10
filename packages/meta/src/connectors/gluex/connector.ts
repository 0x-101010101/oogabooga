import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph/chain'
import { isAddressEqual, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
  type GlueXSupportedChainId,
  gluexQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class GlueXConnector implements AggregatorConnector {
  name = 'gluex' as const
  private readonly apiKey: string
  private readonly baseUrl = 'https://router.gluex.xyz'
  private readonly chainId: GlueXSupportedChainId
  private readonly pid: string

  constructor(apiKey: string, pid: string, chainId: GlueXSupportedChainId) {
    this.apiKey = apiKey
    this.chainId = chainId
    this.pid = pid
  }

  private getChainIdString(): 'berachain' | 'hyperevm' {
    switch (this.chainId) {
      case ChainId.BERACHAIN:
        return 'berachain'
      case ChainId.HYPER_EVM:
        return 'hyperevm'
      default:
        throw new Error(`Unsupported chain id: ${this.chainId}`)
    }
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, timeout } = params

    const requestBody = {
      chainID: this.getChainIdString(),
      inputToken: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS[this.chainId]
        : tokenIn,
      outputToken: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS[this.chainId]
        : tokenOut,
      inputAmount: amount.toString(),
      orderType: 'SELL',
      userAddress: to || zeroAddress,
      outputReceiver: to || zeroAddress,
      uniquePID: this.pid,
    }

    const requestUrl = `${this.baseUrl}/v1/quote`
    logger.debug(
      `[${this.name}]: Making POST request to ${requestUrl}`,
      requestBody,
    )

    const [err, res] = await reliableFetchJson(
      gluexQuoteResponseSchema,
      new Request(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
        },
        body: JSON.stringify(requestBody),
      }),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (err) {
      return safeError(err)
    }

    const { error, result, statusCode } = res

    if (error) {
      if (error.startsWith('Unable to fetch a solution for the user request')) {
        return safeError(new Error('Skip'))
      }
      return safeError(
        new Error(
          `[${this.name}] Swap request failed on internal router, error: ${error}`,
        ),
      )
    }

    if (statusCode !== 200) {
      return safeError(
        new Error(
          `[${this.name}] Swap request failed with status code ${statusCode}`,
        ),
      )
    }

    if (!result) {
      return safeError(
        new Error(`[${this.name}] Swap request failed without result`),
      )
    }

    return safeResult({
      status: 'Success',
      amountIn: result.inputAmount,
      amountOut: result.outputAmount,
      fee: result.routingFee + result.partnerFee,
      internalData: {
        internalRouterAddr: result.router,
        internalCalldata: result.calldata,
      },
      value: result.value,
      aggregator: this.name,
    })
  }
}
