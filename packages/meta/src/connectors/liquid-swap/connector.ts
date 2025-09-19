import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Address } from 'viem'
import { formatUnits, isAddressEqual, parseUnits, zeroAddress } from 'viem'
import { DEFAULT_TIMEOUT, LIQUID_SWAP_BASE_URL } from '../../constants'
import type { TokenDecimalsCache } from '../../token-decimals-cache'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
  type LiquidSwapSupportedChainId,
  liquidSwapQuoteResponseSchema,
  NATIVE_TOKEN_ADDRESS,
} from './types'

export class LiquidSwapConnector implements AggregatorConnector {
  name = 'liquidSwap' as const
  private readonly tokenDecimalsCache: TokenDecimalsCache
  private readonly feeCollector: Address

  constructor(
    readonly chain: LiquidSwapSupportedChainId,
    tokenDecimalsCache: TokenDecimalsCache,
    feeCollector: Address,
  ) {
    this.tokenDecimalsCache = tokenDecimalsCache
    this.feeCollector = feeCollector
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params

    const tokenInDecimals = await this.tokenDecimalsCache.getDecimals(tokenIn)
    const tokenOutDecimals = await this.tokenDecimalsCache.getDecimals(tokenOut)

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
      feeRecipient: this.feeCollector,
      unwrapWHYPE: isAddressEqual(tokenOut, zeroAddress) ? 'true' : 'false',
    })

    const requestUrl = `${LIQUID_SWAP_BASE_URL}/v2/route?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [error, res] = await reliableFetchJson(
      liquidSwapQuoteResponseSchema,
      new Request(requestUrl),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (error) {
      let errorMessage: string
      try {
        errorMessage = JSON.parse(error.message).message
      } catch (_e) {
        errorMessage = error?.message ?? 'Unknown error occurred'
      }
      if (
        errorMessage.startsWith(
          'No valid paths found for the given input amount',
        )
      ) {
        return safeError(new Error('Skip'))
      }
      if (
        errorMessage.startsWith(
          'No viable pools found after applying dex exclusions',
        )
      ) {
        return safeError(new Error('Skip'))
      }
      const result = `[${this.name}]: Swap request failed: ${errorMessage}`
      logger.error(result, {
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
      fee: BigInt(totalFee),
      value: isAddressEqual(tokenIn, zeroAddress) ? amount : 0n,
      aggregator: this.name,
      internalData: {
        internalRouterAddr: res.execution.to,
        internalCalldata: res.execution.calldata,
      },
    })
  }
}
