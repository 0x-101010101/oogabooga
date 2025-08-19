import {
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { Hex } from 'viem'
import { DEFAULT_TIMEOUT, PUBLIC_API_URL } from '../../config'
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
      }),
      DEFAULT_TIMEOUT,
    )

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
    const result = {
      aggregator: this.name,
      status: 'Success',
      amountIn: BigInt(swapData.amountIn),
      amountOut: BigInt(swapData.assumedAmountOut),
      fee: BigInt(swapData.amountOutFee),
    } satisfies SwapQuoteResponse

    if (swapData.hasExecutionParams) {
      return safeResult({
        ...result,
        value: swapData.routerParams.value
          ? BigInt(swapData.routerParams.value)
          : 0n,
        internalRouterAddr: swapData.routerAddr,
        oogaCalldata: {
          referralCode: swapData.routerParams.referralCode,
          swapTokenInfo: {
            inputToken: swapData.routerParams.swapTokenInfo.inputToken,
            inputAmount: BigInt(
              swapData.routerParams.swapTokenInfo.inputAmount,
            ),
            outputToken: swapData.routerParams.swapTokenInfo.outputToken,
            outputQuote: BigInt(
              swapData.routerParams.swapTokenInfo.outputQuote,
            ),
            outputMin: BigInt(swapData.routerParams.swapTokenInfo.outputMin),
            outputReceiver: swapData.routerParams.swapTokenInfo.outputReceiver,
          },
          pathDefinition: swapData.routerParams.pathDefinition as Hex,
          executor: swapData.routerParams.executor,
        },
      })
    }

    return safeResult(result)
  }
}
