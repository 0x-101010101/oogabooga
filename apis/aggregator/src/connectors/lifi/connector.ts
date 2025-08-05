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
import { DEFAULT_TIMEOUT } from '../../config'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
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
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params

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
          }),
          DEFAULT_TIMEOUT,
        )

        if (timeoutErr) {
          const result = `[${this.name}]: Quote request timed out`
          logger.warning(result, {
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
            },
          }),
          DEFAULT_TIMEOUT,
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
          return safeResult({
            status: 'NoWay',
            aggregator: this.name,
          })
        }

        // Use the first (best) route's first step
        const bestRoute = routesRes.routes[0]
        if (!bestRoute.steps || bestRoute.steps.length === 0) {
          return safeResult({
            status: 'NoWay',
            aggregator: this.name,
          })
        }

        quote = bestRoute.steps[0]
      }

      const gasCost =
        quote.estimate?.gasCosts?.reduce((total, gas) => {
          if (gas.estimate) {
            return total + BigInt(gas.estimate)
          }
          return total
        }, 0n) || 0n

      const response: SwapQuoteResponse = {
        status: 'Success',
        amountIn: BigInt(quote.action.fromAmount),
        amountOut: BigInt(quote.estimate?.toAmount || '0'),
        priceImpact: 0,
        fee: 0n,
        gas: gasCost,
        route: quote,
        aggregator: this.name,
        value: quote.transactionRequest?.value
          ? BigInt(quote.transactionRequest.value)
          : 0n,
      }

      logger.debug(
        `[${this.name}]: routerAddr: ${quote.transactionRequest?.to}`,
      )

      if (to && quote.transactionRequest) {
        response.routerAddr = quote.transactionRequest.to as Address
        response.calldata = quote.transactionRequest.data as Hex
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
