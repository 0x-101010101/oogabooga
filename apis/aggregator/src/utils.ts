import { getPublicClient } from '@oogabooga/core'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import type { Address, Hex } from 'viem'
import {
  AGGREGATOR_TYPE_MAP,
  CHAIN_ID,
  DEFAULT_REFERRAL_CODE,
  RPC_URL,
} from './config'
import type { SuccessfulQuote } from './connectors'
import { RouteFactory, type SwapTokenInfo } from './services/routeFactory'

export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

export interface WrapCalldataParams {
  quote: SuccessfulQuote
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

export interface WrappedQuote
  extends Omit<SuccessfulQuote, 'routerAddr' | 'calldata'> {
  hasExecutionArgs: true
  routerAddr: Address
  calldata: Hex
}

/**
 * Wraps a quote's calldata with OBRouter calldata for execution
 * @param params - Parameters for wrapping the calldata
 * @returns The wrapped quote with OBRouter calldata, or null if wrapping is not needed
 */
export function wrapQuoteCalldata(
  params: WrapCalldataParams,
): WrappedQuote | null {
  const {
    quote,
    tokenIn,
    tokenOut,
    to,
    maxSlippage,
    competitorOneQuote,
    competitorTwoQuote,
  } = params

  // No need to wrap calldata for OBRouter
  if (quote.aggregator === 'oogaBooga') {
    return null
  }

  // Check if quote has execution data
  if (!quote.calldata || !quote.routerAddr) {
    return null
  }

  const routeFactory = new RouteFactory()

  // Create SwapTokenInfo for this specific quote
  const swapTokenInfo: SwapTokenInfo = {
    inputToken: tokenIn,
    inputAmount: quote.amountIn,
    outputToken: tokenOut,
    outputQuote: quote.amountOut,
    outputMin:
      (quote.amountOut * BigInt(10000 - 10000 * maxSlippage)) / BigInt(10000),
    outputReceiver: to,
  }

  // Create aggregator-based swap calldata for this quote
  const obRouterCalldata = routeFactory.createAggregatorSwapCalldata({
    tokenInfo: swapTokenInfo,
    outputToken: tokenOut,
    aggregatorRouter: quote.routerAddr,
    aggregatorData: quote.calldata,
    aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
    executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
    referralCode: DEFAULT_REFERRAL_CODE,
    quote: quote.amountOut,
    value: quote.value || 0n,
    competitorOneQuote,
    competitorTwoQuote,
  })

  return {
    status: quote.status,
    amountIn: quote.amountIn,
    amountOut: quote.amountOut,
    fee: quote.fee,
    route: quote.route,
    hasExecutionArgs: true,
    gas: quote.gas,
    value: quote.value || 0n,
    priceImpact: quote.priceImpact,
    routerAddr: OB_ROUTER_ADDRESS[CHAIN_ID],
    calldata: obRouterCalldata,
    aggregator: quote.aggregator,
  }
}
