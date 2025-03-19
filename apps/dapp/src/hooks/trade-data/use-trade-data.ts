import { useSpecialTokensSimulation } from '@/hooks/trade-data/use-special-tokens-simulation'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { calculateGasMargin, formatBigIntTokenAmount } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'
import { encodeFunctionData } from 'viem'
import { useFetchTradeData } from '../use-fetch-trade-data'
import { useTokenUsdPrices } from '../use-token-usd-prices'

export type TradeData = ReturnType<typeof useTradeData>['data']

export const useTradeData = () => {
  const setRouteData = useOBStore.use.setRouteData()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const slippage = useOBPersistedStore.use.slippage()

  const {
    data,
    isFetching,
    error,
    isLoading,
    isParamsChangedFetching,
    isTradeDataRequestFetching,
  } = useFetchTradeData()

  const {
    prices: [fromTokenPrice, toTokenPrice] = [],
  } = useTokenUsdPrices([fromToken, toToken] as const)

  const { isSpecialTokens, simulationResult } = useSpecialTokensSimulation(data)

  const tradeData = useMemo(() => {
    if (
      simulationResult?.expectedOutput &&
      data?.status === 'Success' &&
      data.hasExecutionArgs &&
      isSpecialTokens
    ) {
      // Kep to test further in the future
      // logger.info(
      //   `Expected output ${data.assumedAmountOut}, actual output ${expectedOutput.result}, diff: ${(data.assumedAmountOut - expectedOutput.result) / data.assumedAmountOut} fee ${data.amountOutFee}`
      // );
      // If the output is the same as the outputMin, we don't have to update amountOutMin
      const amountOutMin =
        data.routerArgs.swapTokenInfo.outputQuote ===
        data.routerArgs.swapTokenInfo.outputMin
          ? data.routerArgs.swapTokenInfo.outputMin
          : ((simulationResult.expectedOutput ?? 0n) *
              BigInt((100 - Number(slippage)) * 10_000)) /
            1_000_000n

      let priceImpact = data.priceImpact
      let amountOutFee = data.amountOutFee

      if (simulationResult.expectedOutput !== data.assumedAmountOut) {
        // Recalculate price impact if price changes
        if (fromTokenPrice && toTokenPrice) {
          const tokenInTotal =
            Number(
              formatBigIntTokenAmount(
                data.routerArgs.swapTokenInfo.inputAmount,
                fromToken.decimals,
              ),
            ) * fromTokenPrice
          const tokenOutTotal =
            Number(
              formatBigIntTokenAmount(
                simulationResult.expectedOutput,
                toToken.decimals,
              ),
            ) * toTokenPrice
          priceImpact = (tokenInTotal - tokenOutTotal) / tokenInTotal
        }
        // Recalculate fees based on initial ratio
        if (data.amountOutFee > 0n) {
          amountOutFee =
            (simulationResult.expectedOutput * data.amountOutFee) /
            data.assumedAmountOut
        }
      }

      return {
        ...data,
        assumedAmountOut: simulationResult.expectedOutput,
        amountOutFee,
        priceImpact,
        routerArgs: {
          ...data?.routerArgs,
          swapTokenInfo: {
            ...data.routerArgs.swapTokenInfo,
            outputMin: amountOutMin,
            outputQuote: simulationResult.expectedOutput,
          },
          txdata: encodeFunctionData({
            abi: ObRouterAbi,
            functionName: 'swap',
            args: [
              {
                ...data.routerArgs.swapTokenInfo,
                inputAmount: data.routerArgs.swapTokenInfo.inputAmount,
                outputMin: amountOutMin,
                outputQuote: simulationResult.expectedOutput,
              },
              data.routerArgs.pathDefinition,
              data.routerArgs.executor,
              data.routerArgs.referralCode,
            ],
          }),
        },
      }
    }

    return data
  }, [
    data,
    isSpecialTokens,
    simulationResult?.expectedOutput,
    slippage,
    fromToken.decimals,
    toToken.decimals,
    fromTokenPrice,
    toTokenPrice,
  ])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (data) {
      setRouteData({
        route: data.route,
        tokens: data.tokens,
        competitors: data.competitors ?? [],
      })
    } else {
      setRouteData({
        route: [],
        tokens: [],
        competitors: [],
      })
    }
  }, [data?.route, data?.tokens, data?.competitors])

  const gasEstimation = useEstimateGasCost(
    data,
    isSpecialTokens
      ? simulationResult?.gasUsed
      : BigInt(calculateGasMargin(data?.gasSpent ?? 0, 30)),
  )

  return {
    isTradeDataRequestFetching,
    isLoading,
    isFetching,
    error,
    data: tradeData,
    gasEstimation,
    isParamsChangedFetching,
  }
}
