import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { formatUnits, isAddressEqual, parseUnits, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, FEE_COLLECTOR } from '../../config'
import { LIQUID_SWAP_BASE_URL } from '../../constants'
import tokenDecimalsCache from '../../services/token-decimals-cache'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../base'
import { liquidSwapQuoteResponseSchema, NATIVE_TOKEN_ADDRESS } from './types'

export class LiquidSwapConnector implements AggregatorConnector {
  name = 'liquidSwap' as const
  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage } = params

    const [tokenInDecimals, tokenOutDecimals] = await Promise.all([
      tokenDecimalsCache.getDecimals(tokenIn),
      tokenDecimalsCache.getDecimals(tokenOut),
    ])

    if (tokenInDecimals === null || tokenOutDecimals === null) {
      const msg = `Failed to get decimals for token: ${tokenInDecimals === null ? tokenIn : tokenOut}`
      logger.error(msg, null, {
        tokenIn,
        tokenOut,
      })
      return safeError(new Error(msg))
    }

    const queryParams = new URLSearchParams({
      tokenIn: isAddressEqual(tokenIn, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenIn,
      tokenOut: isAddressEqual(tokenOut, zeroAddress)
        ? NATIVE_TOKEN_ADDRESS
        : tokenOut,
      amountIn: formatUnits(amount, tokenInDecimals).toString(),
      multihop: 'true',
      slippage: (maxSlippage * 100).toString(),
      feeRecipient: FEE_COLLECTOR,
    })

    const requestUrl = `${LIQUID_SWAP_BASE_URL}/v2/route?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      liquidSwapQuoteResponseSchema,
      new Request(requestUrl),
      undefined,
      DEFAULT_TIMEOUT,
    )

    if (error) {
      const result = `[${this.name}]: Swap request failed`
      logger.error(result, error, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(error)
    }

    if (!res.success) {
      const msg = `[${this.name}]: Swap request failed, success is false`
      logger.warning(msg, {
        tokenIn,
        tokenOut,
        amount,
        to,
      })
      return safeError(new Error('Response unsuccessful'))
    }

    const priceImpact =
      Number.parseFloat(res.averagePriceImpact.replace('%', '')) / 100

    const hopSwaps = res.execution.details.hopSwaps.flat()
    logger.debug(`[${this.name}]: Hop swaps: ${JSON.stringify(hopSwaps)}`)

    const totalFee = hopSwaps.reduce((acc, hop) => {
      return acc + hop.fee
    }, 0)

    logger.debug(`[${this.name}]: Total fee: ${totalFee}`)

    return safeResult({
      status: 'Success',
      amountIn: amount,
      amountOut: parseUnits(res.amountOut, tokenOutDecimals),
      priceImpact,
      fee: BigInt(totalFee),
      gas: 0n, // TODO: estimate gas
      route: hopSwaps,
      routerAddr: res.execution.to,
      calldata: res.execution.calldata,
      hasExecutionArgs: !!(res.execution.to && res.execution.calldata),
      value: isAddressEqual(tokenIn, zeroAddress) ? amount : 0n,
      aggregator: this.name,
    })
  }
}
