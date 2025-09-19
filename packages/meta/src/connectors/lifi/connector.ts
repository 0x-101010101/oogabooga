import { createConfig, getQuote, getRoutes } from '@lifi/sdk'
import type { LiFiStep } from '@lifi/types'
import {
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import type { Address, Hex } from 'viem'
import { DEFAULT_TIMEOUT } from '../../constants'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import type { LiFiSupportedChainId } from './types'

export class LiFiConnector implements AggregatorConnector {
  name = 'lifi' as const

  private readonly integrationName = 'test'

  constructor(
    private readonly chainId: LiFiSupportedChainId,
    lifiApiKey: string,
  ) {
    createConfig({
      integrator: this.integrationName,
      apiKey: lifiApiKey,
    })
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    try {
      let quote: LiFiStep

      if (to) {
        const [timeoutErr, quoteRes] = await safeTimeoutPromise(
          getQuote({
            fromChain: this.chainId,
            toChain: this.chainId, // Same chain for DEX aggregation
            fromToken: tokenIn,
            toToken: tokenOut,
            fromAmount: amount.toString(),
            fromAddress: OB_EXECUTOR_ADDRESS[this.chainId],
            toAddress: OB_EXECUTOR_ADDRESS[this.chainId], // Same address for same-chain swaps
            slippage: maxSlippage, // LiFi expects slippage as a decimal (0.01 = 1%)
            denyExchanges: ['oogaboogameta'],
          }),
          timeout ?? DEFAULT_TIMEOUT,
        )

        if (timeoutErr) {
          const result = `[${this.name}]: Quote request timed out`
          // No need to warn on timeout
          logger.info(result, {
            tokenIn,
            tokenOut,
            amount: amount.toString(),
            to,
          })
          return safeError(timeoutErr)
        }

        quote = quoteRes
      } else {
        const [timeoutErr, routesRes] = await safeTimeoutPromise(
          getRoutes({
            fromChainId: this.chainId,
            toChainId: this.chainId, // Same chain for DEX aggregation
            fromTokenAddress: tokenIn,
            toTokenAddress: tokenOut,
            fromAmount: amount.toString(),
            options: {
              slippage: maxSlippage,
              order: 'CHEAPEST',
              integrator: this.integrationName,
              exchanges: {
                deny: ['oogaboogameta'],
              },
            },
          }),
          timeout ?? DEFAULT_TIMEOUT,
        )

        if (timeoutErr) {
          const result = `[${this.name}]: Routes request timed out`
          logger.warning(result, {
            tokenIn,
            tokenOut,
            amount: amount.toString(),
          })
          return safeError(timeoutErr)
        }

        if (!routesRes.routes || routesRes.routes.length === 0) {
          return safeError(new Error('Skip'))
        }

        // Use the first (best) route's first step
        const bestRoute = routesRes.routes[0]
        if (!bestRoute.steps || bestRoute.steps.length === 0) {
          return safeError(new Error('Skip'))
        }

        quote = bestRoute.steps[0]
      }

      if (!quote.transactionRequest) {
        return safeError(new Error('No transaction request found'))
      }

      const response: SwapQuoteResponse = {
        status: 'Success',
        amountIn: BigInt(quote.action.fromAmount),
        amountOut: BigInt(quote.estimate?.toAmount || '0'),
        fee: 0n,
        aggregator: this.name,
        value: BigInt(quote.transactionRequest.value ?? 0n),
        internalData: {
          internalRouterAddr: quote.transactionRequest.to as Address,
          internalCalldata: quote.transactionRequest.data as Hex,
        },
      }

      return safeResult(response)
    } catch (error) {
      const result = `[${this.name}]: Unexpected error during quote request`
      logger.error(result, error, {
        tokenIn,
        tokenOut,
        amount: amount.toString(),
      })
      return safeError(
        error instanceof Error ? error : new Error(String(error)),
      )
    }
  }
}
