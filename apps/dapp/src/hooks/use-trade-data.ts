import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { getErrorArray, isBerachain } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'
import { type Hex, encodeFunctionData } from 'viem'
import { useAccount, useSimulateContract } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'

export type TradeData = ReturnType<typeof useTradeData>['data']

export const useTradeData = () => {
  const { address, chainId } = useAccount()
  const setRouteData = useOBStore.use.setRouteData()

  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')

  const { data, isFetching, error, isLoading, isParamsChangedFetching } =
    useFetchTradeData()

  // Simulate amount output
  const { data: expectedOutput } = useSimulateContract(
    data?.hasExecutionArgs
      ? {
          address: data?.routerAddr,
          abi: ObRouterAbi,
          functionName: 'swap',
          args:
            data?.hasExecutionArgs && data.routerArgs
              ? [
                  {
                    ...{
                      ...data.routerArgs.swapTokenInfo,
                      inputAmount: data.routerArgs.swapTokenInfo.inputAmount,
                      outputQuote: data.routerArgs.swapTokenInfo.outputQuote,
                    },
                    // Get the values if there were no boundaries
                    outputMin: 1n,
                  },
                  data.routerArgs.pathDefinition as Hex,
                  data.routerArgs.executor,
                  data.routerArgs.referralCode,
                ]
              : undefined,
          value: data?.routerArgs?.value ?? 0n,
          query: {
            enabled:
              data?.status === 'Success' &&
              !!address &&
              isBerachain(chainId) &&
              !isFetching,
          },
        }
      : {},
  )

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({
    type: 'apiError',
    errors,
  })

  const tradeData = useMemo(() => {
    if (
      expectedOutput?.result &&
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
          : ((expectedOutput?.result ?? 0n) *
              BigInt((100 - slippage) * 10_000)) /
            1_000_000n

      return {
        ...data,
        assumedAmountOut: expectedOutput.result,
        routerArgs: {
          ...data?.routerArgs,
          swapTokenInfo: {
            ...data.routerArgs.swapTokenInfo,
            outputMin: amountOutMin,
            outputQuote: expectedOutput.result,
          },
          txdata: encodeFunctionData({
            abi: ObRouterAbi,
            functionName: 'swap',
            args: [
              {
                ...data.routerArgs.swapTokenInfo,
                inputAmount: data.routerArgs.swapTokenInfo.inputAmount,
                outputMin: amountOutMin,
                outputQuote: expectedOutput.result,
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
  }, [data, expectedOutput, slippage])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (tradeData) {
      setRouteData({
        route: tradeData.route,
        tokens: tradeData.tokens,
        competitors: tradeData.competitors ?? [],
      })
    }
  }, [data?.route, data?.tokens, setRouteData, tradeData])

  const tradeDataFetchingError = useMemo(
    () => (error ? [error] : null),
    [error],
  )
  useToastMessages({ type: 'apiError', errors: tradeDataFetchingError })

  return {
    isLoading,
    isFetching,
    error,
    data: tradeData,
    isParamsChangedFetching,
  }
}
