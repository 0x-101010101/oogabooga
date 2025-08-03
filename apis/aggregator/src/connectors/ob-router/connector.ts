import {
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph'
import type { Hex } from 'viem'
import { DEFAULT_TIMEOUT, ROUTER_API_URL } from '../../config'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { getRouterAPIClient, type RouterAPIClient } from './types'

export class OBRouterConnector implements AggregatorConnector {
  name = 'oogaBooga' as const
  routerClient: RouterAPIClient
  constructor(readonly chainId: ChainId) {
    this.routerClient = getRouterAPIClient(ROUTER_API_URL)
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params
    const [err, swapQuery] = await safeTimeoutPromise(
      this.routerClient.route.swap.v1.get({
        query: {
          tokenIn,
          tokenOut,
          amount,
          to,
          maxSlippage,
        },
      }),
      DEFAULT_TIMEOUT,
    )

    logger.debug('swapQuery', { swapQuery })

    if (err) {
      const res = `[${this.name}]: Swap request timed out failure on internal router`
      logger.warning(res, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(err)
    }

    if (!swapQuery.data) {
      const res = `[${this.name}]: Swap request failure`
      logger.warning(res, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(new Error(res))
    }

    const swapData = swapQuery.data
    if (swapData.status === 'NoWay') {
      return safeResult({
        aggregator: this.name,
        status: 'NoWay',
        blockNumber: swapData.blockNumber,
      })
    }
    let result: SwapQuoteResponse = {
      aggregator: this.name,
      status: 'Success',
      amountIn: BigInt(swapData.amountIn),
      amountOut: BigInt(swapData.assumedAmountOut),
      priceImpact: swapData.priceImpact,
      fee: BigInt(swapData.amountOutFee),
      gas: BigInt(swapData.gasSpent),
      route: swapData.route,
      blockNumber: swapData.blockNumber,
    }

    if (swapData.hasExecutionArgs) {
      result = {
        ...result,
        routerAddr: swapData.routerAddr,
        calldata: swapData.routerArgs.txdata as Hex,
      }
    }

    return safeResult(result)
  }
}
