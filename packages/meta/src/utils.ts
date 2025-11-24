import {
  type Safe,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { Native } from '@oogabooga/graph/currency'
import { RouteFactory } from '@oogabooga/meta'
import { OBRouterAbi } from '@oogabooga/meta/abi'
import type {
  SimulatedQuote,
  SimulatedQuoteWithoutInternalData,
  SimulatedQuoteWithPriceImpact,
  SuccessfulQuote,
  SwapTokenInfo,
  WrapCalldataParams,
  WrappedQuote,
} from '@oogabooga/meta/types'
import {
  type Address,
  encodeFunctionData,
  formatUnits,
  isAddressEqual,
  maxUint128,
} from 'viem'
import type { TokenPriceWatcher } from './price-watcher'
import type { TokenDecimalsCache } from './token-decimals-cache'

const DEFAULT_REFERRAL_CODE = 3

/**
 * Wraps a quote's calldata with OBRouter calldata for execution
 * @param params - Parameters for wrapping the calldata
 * @returns The wrapped quote with OBRouter calldata, or null if wrapping is not needed
 */
export function wrapQuoteCalldata(
  params: WrapCalldataParams,
  isSimulation: boolean,
): Safe<WrappedQuote> {
  const { quote, maxSlippage, ...baseParams } = params

  return createCalldata({
    quote,
    outputQuote:
      quote.aggregator === 'oogaBooga' && isSimulation
        ? maxUint128
        : quote.amountOut,
    outputMin: isSimulation
      ? 1n
      : calculateSlippage(quote.amountOut, params.maxSlippage),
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
  quote: SimulatedQuote | WrappedQuote,
  tokenInAddress: Address,
  tokenOutAddress: Address,
  tokenPriceWatcher: TokenPriceWatcher,
  tokenDecimalsCache: TokenDecimalsCache,
): SafePromise<number | null> {
  const tokenInSpotPrice = tokenPriceWatcher.getPrice(tokenInAddress)
  const tokenOutSpotPrice = tokenPriceWatcher.getPrice(tokenOutAddress)

  const tokenInDecimals = await tokenDecimalsCache.getDecimals(tokenInAddress)
  const tokenOutDecimals = await tokenDecimalsCache.getDecimals(tokenOutAddress)

  if (
    !tokenInSpotPrice ||
    !tokenOutSpotPrice ||
    !tokenInDecimals ||
    !tokenOutDecimals
  ) {
    logger.warning('Failed to calculate price impact', {
      tokenInAddress,
      tokenOutAddress,
      tokenInSpotPrice,
      tokenOutSpotPrice,
    })
    return safeResult(null)
  }

  const spotPrice = tokenInSpotPrice / tokenOutSpotPrice

  const normalizedAmountIn = formatUnits(quote.amountIn, tokenInDecimals)
  const normalizedAmountOut = formatUnits(
    'simulationAmountOut' in quote
      ? quote.simulationAmountOut
      : quote.amountOut,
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
  executor: Address
  routerAddr: Address
  aggregatorType: number
  aggregatorCommandCode: number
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
    executor,
    routerAddr,
    aggregatorType,
    aggregatorCommandCode,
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
  // if the diff is greater than 1, return error
  if (Math.abs(Number(quote.amountIn) - Number(amountIn)) > 1)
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

  const routeFactory = new RouteFactory({
    aggregatorCommandCode,
  })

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
    aggregatorType,
    executor,
    referralCode: referralCode ?? DEFAULT_REFERRAL_CODE,
    quote: outputQuote,
    value: quote.value || 0n,
    competitorOneQuote,
    competitorTwoQuote,
  })

  return safeResult({
    ...quote,
    routerAddr,
    calldata: obRouterCalldata,
  })
}

/**
 * Updates calldata with simulation results for SimulatedQuote
 */
export function updateCalldataWithSimulation(
  simulatedQuote: SimulatedQuoteWithPriceImpact,
  params: BaseCalldataParams,
): Safe<SimulatedQuoteWithoutInternalData> {
  const { simulationAmountOut } = simulatedQuote
  const minAmountOut = calculateSlippage(
    simulationAmountOut,
    params.maxSlippage,
  )

  const [calldataError, calldataResult] = createCalldata({
    quote: simulatedQuote,
    outputQuote: simulationAmountOut,
    outputMin: minAmountOut,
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
    minAmountOut,
  } satisfies SimulatedQuoteWithoutInternalData)
}
