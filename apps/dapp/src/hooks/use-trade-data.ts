import { CONFIG } from '@/config/env'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { TRADING_LEDGER_ABI } from '@/lib/abi/trading-ledger-abi'
import { getTxnArgsWithMinOutput } from '@/lib/swap'
import { formatBigIntTokenAmount, getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { getUnlimitedBalanceStateOverrides } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { encodeFunctionData, hexToBigInt, zeroAddress } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'
import { useTokenUsdPrices } from './use-token-usd-prices'

export type TradeData = ReturnType<typeof useTradeData>['data']

type UseTradeDataParams = {
  isTradingCompetition?: boolean
}

export const useTradeData = ({ isTradingCompetition }: UseTradeDataParams) => {
  const { address } = useAccount()
  const setRouteData = useOBStore.use.setRouteData()

  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')

  const { data, isFetching, error, isLoading, isParamsChangedFetching } =
    useFetchTradeData({ isTradingCompetition })

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const client = usePublicClient()

  const {
    prices: [fromTokenPrice, toTokenPrice] = [],
  } = useTokenUsdPrices([fromToken, toToken] as const)

  const { data: simulationResult } = useQuery({
    queryFn: async (): Promise<
      { expectedOutput: bigint; gasUsed: bigint } | undefined
    > => {
      if (!data?.hasExecutionArgs) {
        return
      }
      const res = await client?.simulate({
        blocks: [
          {
            calls: [
              {
                to: isTradingCompetition
                  ? CONFIG.TRADING_LEDGER_CONTRACT
                  : data.routerAddr,
                abi: isTradingCompetition ? TRADING_LEDGER_ABI : ObRouterAbi,
                functionName: 'swap',
                args: getTxnArgsWithMinOutput(data),
                value: isTradingCompetition
                  ? 0n
                  : (data.routerArgs.value ?? 0n),
                from: address ?? zeroAddress,
              },
            ],
            stateOverrides: getUnlimitedBalanceStateOverrides(
              address ?? zeroAddress,
              data.routerArgs.swapTokenInfo.inputToken,
              data.routerAddr,
            ),
          },
        ],
      })
      if (!res) {
        return
      }
      const { data: expectedOutput, gasUsed, status } = res[0].calls[0]
      if (status === 'success') {
        return { expectedOutput: hexToBigInt(expectedOutput), gasUsed }
      }
    },
    queryKey: [
      'TradeDataGasCost',
      data?.assumedAmountOut.toString(),
      isTradingCompetition,
    ],
    enabled: data?.status === 'Success' && !isFetching,
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({
    type: 'apiError',
    errors,
  })

  const tradeData = useMemo(() => {
    if (
      simulationResult?.expectedOutput &&
      data?.status === 'Success' &&
      data.hasExecutionArgs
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
              BigInt((100 - slippage) * 10_000)) /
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
            abi: isTradingCompetition ? TRADING_LEDGER_ABI : ObRouterAbi,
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
    simulationResult?.expectedOutput,
    slippage,
    isTradingCompetition,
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
    }
  }, [data?.route, data?.tokens, data?.competitors])

  const tradeDataFetchingError = useMemo(
    () => (error ? [error] : null),
    [error],
  )
  useToastMessages({ type: 'apiError', errors: tradeDataFetchingError })

  const gasEstimation = useEstimateGasCost(data, simulationResult?.gasUsed)

  return {
    isLoading,
    isFetching,
    error,
    data: tradeData,
    gasEstimation,
    isParamsChangedFetching,
  }
}
