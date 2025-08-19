import { getPublicClient } from '@oogabooga/core'
import { OB_EXECUTOR_ADDRESS, OB_ROUTER_ADDRESS } from '@oogabooga/graph/config'
import { Native } from '@oogabooga/graph/currency'
import {
  type Address,
  encodeFunctionData,
  formatUnits,
  type Hex,
  isAddressEqual,
  maxUint128,
} from 'viem'
import { OBRouterAbi } from '../abi/OBRouter.abi'
import {
  AGGREGATOR_TYPE_MAP,
  CHAIN_ID,
  DEFAULT_REFERRAL_CODE,
  RPC_URL,
} from './config'
import type { SimulatedQuote, SuccessfulQuote } from './connectors'
import priceCache from './services/price-cache'
import { RouteFactory, type SwapTokenInfo } from './services/routeFactory'
import tokenDecimalsCache from './services/token-decimals-cache'

export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

export interface WrapCalldataParams {
  amountIn: bigint
  quote: SuccessfulQuote & { priceImpact?: number }
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
}

export type WrappedQuote = SuccessfulQuote & {
  routerAddr: Address
  calldata: Hex
  priceImpact?: number
}

/**
 * Wraps a quote's calldata with OBRouter calldata for execution
 * @param params - Parameters for wrapping the calldata
 * @returns The wrapped quote with OBRouter calldata, or null if wrapping is not needed
 */
export function wrapQuoteCalldata(params: WrapCalldataParams): WrappedQuote {
  const {
    quote,
    tokenIn,
    tokenOut,
    to,
    maxSlippage,
    competitorOneQuote,
    competitorTwoQuote,
    amountIn,
  } = params

  // Check if quote has execution data
  if (!quote.internalRouterAddr) {
    throw new Error('Quote has no router address')
  }

  // No need to wrap calldata for OBRouter
  if (quote.aggregator === 'oogaBooga') {
    if (!quote.oogaCalldata) throw new Error('Ooga Quote has no swapTokenInfo')

    return {
      ...quote,
      routerAddr: quote.internalRouterAddr,
      calldata: encodeFunctionData({
        abi: OBRouterAbi,
        functionName: 'swap',
        args: [
          {
            inputToken: quote.oogaCalldata.swapTokenInfo.inputToken,
            inputAmount: quote.oogaCalldata.swapTokenInfo.inputAmount,
            outputToken: quote.oogaCalldata.swapTokenInfo.outputToken,
            outputQuote: maxUint128,
            outputMin: 1n,
            outputReceiver: quote.oogaCalldata.swapTokenInfo.outputReceiver,
          },
          quote.oogaCalldata.pathDefinition,
          quote.oogaCalldata.executor,
          quote.oogaCalldata.referralCode,
        ],
      }),
      priceImpact: quote.priceImpact,
    }
  }

  if (!quote.internalCalldata) throw new Error('Quote has no internal calldata')
  if (quote.amountIn !== amountIn)
    throw new Error('Quote amountIn does not match amountIn')

  if (
    isAddressEqual(tokenIn, Native.address) &&
    (!quote.value || quote.value !== quote.amountIn)
  ) {
    throw new Error(
      'Quote value does not match amountIn for native token origin swap',
    )
  }

  const routeFactory = new RouteFactory()

  // Create SwapTokenInfo for this specific quote
  const swapTokenInfo: SwapTokenInfo = {
    inputToken: tokenIn,
    inputAmount: quote.amountIn,
    outputToken: tokenOut,
    outputQuote: quote.amountOut,
    outputMin: calculateSlippage(quote.amountOut, maxSlippage),
    outputReceiver: to,
  }

  // Create aggregator-based swap calldata for this quote
  const obRouterCalldata = routeFactory.createAggregatorSwapCalldata({
    tokenInfo: swapTokenInfo,
    outputToken: tokenOut,
    aggregatorRouter: quote.internalRouterAddr,
    aggregatorData: quote.internalCalldata,
    aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
    executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
    referralCode: DEFAULT_REFERRAL_CODE,
    quote: quote.amountOut,
    value: quote.value || 0n,
    competitorOneQuote,
    competitorTwoQuote,
  })

  const result: WrappedQuote = {
    status: quote.status,
    amountIn: quote.amountIn,
    amountOut: quote.amountOut,
    fee: quote.fee,
    value: quote.value || 0n,
    routerAddr: OB_ROUTER_ADDRESS[CHAIN_ID],
    calldata: obRouterCalldata,
    aggregator: quote.aggregator,
  }

  if (quote.priceImpact) {
    result.priceImpact = quote.priceImpact
  }

  return result
}

/**
 * Calculates price impact for a given quote
 * @param quote - The successful quote
 * @param tokenInAddress - Address of the input token
 * @param tokenOutAddress - Address of the output token
 * @returns Price impact as a number, or null if it cannot be calculated
 */
export async function calculatePriceImpact(
  quote: SimulatedQuote,
  tokenInAddress: Address,
  tokenOutAddress: Address,
): Promise<number | null> {
  const tokenInSpotPrice = await priceCache.getPrice(tokenInAddress)
  const tokenOutSpotPrice = await priceCache.getPrice(tokenOutAddress)

  const tokenInDecimals = await tokenDecimalsCache.getDecimals(tokenInAddress)
  const tokenOutDecimals = await tokenDecimalsCache.getDecimals(tokenOutAddress)

  if (
    !tokenInSpotPrice ||
    !tokenOutSpotPrice ||
    !tokenInDecimals ||
    !tokenOutDecimals
  ) {
    return null
  }

  const spotPrice = tokenInSpotPrice / tokenOutSpotPrice

  const normalizedAmountIn = formatUnits(quote.amountIn, tokenInDecimals)
  const normalizedAmountOut = formatUnits(
    quote.simulationAmountOut,
    tokenOutDecimals,
  )

  const executionPrice =
    Number(normalizedAmountOut) / Number(normalizedAmountIn)

  const priceImpact = (executionPrice - spotPrice) / spotPrice

  return priceImpact
}

export const calculateSlippage = (quote: bigint, maxSlippage: number) => {
  return (quote * BigInt(10000 - 10000 * maxSlippage)) / BigInt(10000)
}
