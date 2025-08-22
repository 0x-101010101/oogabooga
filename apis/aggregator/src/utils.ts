import {
  getPublicClient,
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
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
import type { SuccessfulQuote } from './connectors'
import priceCache from './services/price-cache'
import { RouteFactory, type SwapTokenInfo } from './services/routeFactory'
import tokenDecimalsCache from './services/token-decimals-cache'

export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)

export interface WrapCalldataParams {
  amountIn: bigint
  quote: SuccessfulQuote
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
  referralCode?: number
}

export type WrappedQuote = SuccessfulQuote & {
  routerAddr: Address
  calldata: Hex
}

export type SimulatedQuote = WrappedQuote & {
  gas: bigint
  simulationAmountOut: bigint
}

export type QuoteWithPriceImpact = SimulatedQuote & {
  priceImpact?: number
}

export type WrappedQuoteWithPriceImpact = Omit<
  QuoteWithPriceImpact,
  'internalData'
>

/**
 * Wraps a quote's calldata with OBRouter calldata for execution
 * @param params - Parameters for wrapping the calldata
 * @returns The wrapped quote with OBRouter calldata, or null if wrapping is not needed
 */
export function wrapQuoteCalldata(
  params: WrapCalldataParams,
): Safe<WrappedQuote> {
  const { quote, maxSlippage, ...baseParams } = params

  return createCalldata({
    quote,
    outputQuote:
      quote.aggregator === 'oogaBooga' ? maxUint128 : quote.amountOut,
    outputMin: 1n,
    maxSlippage,
    ...baseParams,
  })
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
): SafePromise<number> {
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
    return safeError(new Error('Failed to calculate price impact'))
  }

  const spotPrice = tokenInSpotPrice / tokenOutSpotPrice

  const normalizedAmountIn = formatUnits(quote.amountIn, tokenInDecimals)
  const normalizedAmountOut = formatUnits(
    quote.simulationAmountOut,
    tokenOutDecimals,
  )

  const executionPrice =
    Number(normalizedAmountOut) / Number(normalizedAmountIn)

  const priceImpact = (spotPrice - executionPrice) / spotPrice

  return safeResult(priceImpact)
}

export const calculateSlippage = (quote: bigint, maxSlippage: number) => {
  return (quote * BigInt(10000 - 10000 * maxSlippage)) / BigInt(10000)
}

interface BaseCalldataParams {
  tokenIn: Address
  tokenOut: Address
  to: Address
  maxSlippage: number
  competitorOneQuote: bigint
  competitorTwoQuote: bigint
  amountIn: bigint
  referralCode?: number
}

interface CreateCalldataParams extends BaseCalldataParams {
  quote: SuccessfulQuote
  outputQuote: bigint // For oogaBooga: maxUint128 or simulationAmountOut. For external: quote.amountOut or simulationAmountOut
  outputMin: bigint // For oogaBooga: 1n or calculated slippage. For external: calculated slippage
}

/**
 * Shared function to create calldata for both initial wrapping and simulation updates
 */
function createCalldata(params: CreateCalldataParams): Safe<WrappedQuote> {
  const {
    quote,
    tokenIn,
    tokenOut,
    to,
    competitorOneQuote,
    competitorTwoQuote,
    amountIn,
    outputQuote,
    outputMin,
    referralCode,
  } = params

  // For oogaBooga quotes
  if (quote.aggregator === 'oogaBooga') {
    return safeResult({
      ...quote,
      routerAddr: quote.internalData.internalRouterAddr,
      calldata: encodeFunctionData({
        abi: OBRouterAbi,
        functionName: 'swap',
        args: [
          {
            inputToken:
              quote.internalData.oogaCalldata.swapTokenInfo.inputToken,
            inputAmount:
              quote.internalData.oogaCalldata.swapTokenInfo.inputAmount,
            outputToken:
              quote.internalData.oogaCalldata.swapTokenInfo.outputToken,
            outputQuote,
            outputMin,
            outputReceiver:
              quote.internalData.oogaCalldata.swapTokenInfo.outputReceiver,
          },
          quote.internalData.oogaCalldata.pathDefinition,
          quote.internalData.oogaCalldata.executor,
          quote.internalData.oogaCalldata.referralCode,
        ],
      }),
    })
  }

  // Validation for external aggregators
  if (quote.amountIn !== amountIn)
    return safeError(
      new Error(
        `Quote amountIn does not match amountIn, aggregator: ${quote.aggregator}, amountIn: ${amountIn}, quote.amountIn: ${quote.amountIn}`,
      ),
    )

  if (
    isAddressEqual(tokenIn, Native.address) &&
    (!quote.value || quote.value !== quote.amountIn)
  ) {
    return safeError(
      new Error(
        `Quote value does not match amountIn for native token origin swap, aggregator: ${quote.aggregator}, value: ${quote.value}, amountIn: ${amountIn}`,
      ),
    )
  }

  // Validate that external aggregator quotes have required internalData
  if (
    !quote.internalData?.internalRouterAddr ||
    !quote.internalData?.internalCalldata
  ) {
    return safeError(
      new Error(
        `External aggregator ${quote.aggregator} missing required internalData: internalRouterAddr=${!!quote.internalData?.internalRouterAddr}, internalCalldata=${!!quote.internalData?.internalCalldata}`,
      ),
    )
  }

  const routeFactory = new RouteFactory()

  const swapTokenInfo: SwapTokenInfo = {
    inputToken: tokenIn,
    inputAmount: quote.amountIn,
    outputToken: tokenOut,
    outputQuote,
    outputMin,
    outputReceiver: to,
  }

  const obRouterCalldata = routeFactory.createAggregatorSwapCalldata({
    tokenInfo: swapTokenInfo,
    outputToken: tokenOut,
    aggregatorRouter: quote.internalData.internalRouterAddr,
    aggregatorData: quote.internalData.internalCalldata,
    aggregatorType: AGGREGATOR_TYPE_MAP[quote.aggregator],
    executor: OB_EXECUTOR_ADDRESS[CHAIN_ID],
    referralCode: referralCode ?? DEFAULT_REFERRAL_CODE,
    quote: outputQuote,
    value: quote.value || 0n,
    competitorOneQuote,
    competitorTwoQuote,
  })

  return safeResult({
    ...quote,
    routerAddr: OB_ROUTER_ADDRESS[CHAIN_ID],
    calldata: obRouterCalldata,
  })
}

/**
 * Updates calldata with simulation results for SimulatedQuote
 */
export function updateCalldataWithSimulation(
  simulatedQuote: QuoteWithPriceImpact,
  params: BaseCalldataParams,
): Safe<WrappedQuoteWithPriceImpact> {
  const { simulationAmountOut } = simulatedQuote

  const [calldataError, calldataResult] = createCalldata({
    quote: simulatedQuote,
    outputQuote: simulationAmountOut,
    outputMin: calculateSlippage(simulationAmountOut, params.maxSlippage),
    ...params,
  })

  if (calldataError) {
    return safeError(calldataError)
  }

  const { internalData: _, ...rest } = simulatedQuote
  return safeResult({
    ...rest,
    routerAddr: calldataResult.routerAddr,
    calldata: calldataResult.calldata,
  } satisfies WrappedQuoteWithPriceImpact)
}
