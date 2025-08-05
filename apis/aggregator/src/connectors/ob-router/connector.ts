import {
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph'
import type { Hex } from 'viem'
import { DEFAULT_TIMEOUT, PUBLIC_API_KEY, PUBLIC_API_URL } from '../../config'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { getPublicAPIClient, type PublicAPIClient } from './types'

export class OBRouterConnector implements AggregatorConnector {
  name = 'oogaBooga' as const
  routerClient: PublicAPIClient
  constructor(readonly chainId: ChainId) {
    this.routerClient = getPublicAPIClient(PUBLIC_API_URL)
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params
    const [err, swapQuery] = await safeTimeoutPromise(
      this.routerClient.v1.swap.get({
        query: {
          tokenIn,
          tokenOut,
          amount,
          to,
          slippage: maxSlippage,
        },
        headers: {
          Authorization: `Bearer ${PUBLIC_API_KEY}`,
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
      gas: BigInt(swapData.gas),
      blockNumber: swapData.blockNumber,
      route: [],
    }

    if (swapData.hasExecutionParams) {
      result = {
        ...result,
        route: swapData.route,
        routerAddr: swapData.routerAddr,
        calldata: swapData.routerParams.pathDefinition as Hex,
      }
    }

    return safeResult(result)
  }
}
