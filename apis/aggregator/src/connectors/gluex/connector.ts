import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId } from '@oogabooga/graph'
import { isAddressEqual, zeroAddress } from 'viem'
import type { AggregatorSupportedChainId } from '../../config'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { gluexQuoteResponseSchema, NATIVE_TOKEN_ADDRESS } from './types'

export class GlueXConnector implements AggregatorConnector {
  name = 'gluex' as const
  private readonly apiKey: string
  private readonly baseUrl = 'https://router.gluex.xyz'
  private readonly chainId: AggregatorSupportedChainId
  private readonly pid: string

  constructor(
    apiKey: string,
    pid: string,
    chainId: AggregatorSupportedChainId,
  ) {
    this.apiKey = apiKey
    this.chainId = chainId
    this.pid = pid
  }

  private getChainIdString(): string {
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
    const { tokenIn, tokenOut, amount, to } = params

    const requestBody = {
      chainID: this.getChainIdString(),
      inputToken: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      outputToken: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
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
    )

    if (err || res.statusCode !== 200) {
      const res = `[${this.name}]: Swap request failed on internal router`
      logger.warning(res, {
        tokenIn,
        tokenOut,
        amount,
        to,
        error: err,
      })
      return safeError(
        err || new Error('Swap request failed on internal router'),
      )
    }

    const result = res.result

    return safeResult({
      status: 'Success',
      amountIn: result.inputAmount,
      amountOut: result.outputAmount,
      fee: result.routingFee + result.partnerFee,
      routerAddr: result.router,
      calldata: result.calldata,
      hasExecutionArgs: !!(result.router && result.calldata),
      value: result.value,
      aggregator: this.name,
    })
  }
}
