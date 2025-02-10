import { IS_DEV_ENV } from '@/config/env'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray, isBerachainMainnet } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { hexToBigInt } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'

export type TradeData = ReturnType<typeof useTradeData>['data']

export const useTradeData = () => {
  const { address } = useAccount()
  const { chainId } = useObConfig()
  const setRouteData = useOBStore.use.setRouteData()
  const queryClient = useQueryClient()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  // const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  // const gasFees = useOBStore.use.gasFees()

  // const _usersFees = gasFees ? gasFees[usersGasSpeed] : undefined

  // const swapForm = useSwapFormContext()
  // const slippage = swapForm.watch('slippage')

  const { data, isFetching, error, isLoading, isParamsChangedFetching } =
    useFetchTradeData()

  // const fromToken = useOBStore.use.fromToken()
  // const toToken = useOBStore.use.toToken()
  const client = usePublicClient()

  // const {
  //   prices: [fromTokenPrice, toTokenPrice] = [],
  // } = useTokenUsdPrices([fromToken, toToken] as const)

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
                to: data.routerAddr,
                data: data.routerArgs.txdata,
                value: data.routerArgs.value ?? 0n,
                from: address,
                // abi: ObRouterAbi,
                // functionName: 'swap',
                // args: getTxnArgsWithMinOutput(data),
                // value: data.routerArgs.value ?? 0n,
                // from: address ?? zeroAddress,
                // maxPriorityFeePerGas: usersFees?.maxPriorityFee
                //   ? parseUnits(
                //       String(usersFees.maxPriorityFee),
                //       DEFAULT_FROM_TOKEN.decimals,
                //     )
                //   : undefined,
                // maxFeePerGas: usersFees?.maxFee
                //   ? parseUnits(
                //       String(usersFees.maxFee),
                //       DEFAULT_FROM_TOKEN.decimals,
                //     )
                //   : undefined,
              },
            ],
            // stateOverrides: getUnlimitedBalanceStateOverrides(
            //   address ?? zeroAddress,
            //   data.routerArgs.swapTokenInfo.inputToken,
            //   data.routerAddr,
            // ),
          },
        ],
      })
      if (!res) {
        return
      }
      const { data: expectedOutput, gasUsed, status } = res[0].calls[0]
      if (status === 'failure') {
        // Refresh again if the simulation fails
        queryClient.invalidateQueries({
          queryKey: ['TradeDataQueryKey'],
        })
      } else {
        return { expectedOutput: hexToBigInt(expectedOutput), gasUsed }
      }
    },
    queryKey: ['TradeDataGasCost', data?.assumedAmountOut.toString()],
    enabled:
      !isFrozenTradeData &&
      data?.status === 'Success' &&
      !isFetching &&
      !!chainId &&
      IS_DEV_ENV
        ? true
        : isBerachainMainnet(chainId),
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({
    type: 'apiError',
    errors,
  })

  // const tradeData = useMemo(() => {
  //   if (
  //     simulationResult?.expectedOutput &&
  //     data?.status === 'Success' &&
  //     data.hasExecutionArgs
  //   ) {
  //     // Kep to test further in the future
  //     // logger.info(
  //     //   `Expected output ${data.assumedAmountOut}, actual output ${expectedOutput.result}, diff: ${(data.assumedAmountOut - expectedOutput.result) / data.assumedAmountOut} fee ${data.amountOutFee}`
  //     // );
  //     // If the output is the same as the outputMin, we don't have to update amountOutMin
  //     const amountOutMin =
  //       data.routerArgs.swapTokenInfo.outputQuote ===
  //       data.routerArgs.swapTokenInfo.outputMin
  //         ? data.routerArgs.swapTokenInfo.outputMin
  //         : ((simulationResult.expectedOutput ?? 0n) *
  //             BigInt((100 - slippage) * 10_000)) /
  //           1_000_000n

  //     let priceImpact = data.priceImpact
  //     let amountOutFee = data.amountOutFee

  //     if (simulationResult.expectedOutput !== data.assumedAmountOut) {
  //       // Recalculate price impact if price changes
  //       if (fromTokenPrice && toTokenPrice) {
  //         const tokenInTotal =
  //           Number(
  //             formatBigIntTokenAmount(
  //               data.routerArgs.swapTokenInfo.inputAmount,
  //               fromToken.decimals,
  //             ),
  //           ) * fromTokenPrice
  //         const tokenOutTotal =
  //           Number(
  //             formatBigIntTokenAmount(
  //               simulationResult.expectedOutput,
  //               toToken.decimals,
  //             ),
  //           ) * toTokenPrice
  //         priceImpact = (tokenInTotal - tokenOutTotal) / tokenInTotal
  //       }
  //       // Recalculate fees based on initial ratio
  //       if (data.amountOutFee > 0n) {
  //         amountOutFee =
  //           (simulationResult.expectedOutput * data.amountOutFee) /
  //           data.assumedAmountOut
  //       }
  //     }

  //     return {
  //       ...data,
  //       assumedAmountOut: simulationResult.expectedOutput,
  //       amountOutFee,
  //       priceImpact,
  //       routerArgs: {
  //         ...data?.routerArgs,
  //         swapTokenInfo: {
  //           ...data.routerArgs.swapTokenInfo,
  //           outputMin: amountOutMin,
  //           outputQuote: simulationResult.expectedOutput,
  //         },
  //         txdata: encodeFunctionData({
  //           abi: ObRouterAbi,
  //           functionName: 'swap',
  //           args: [
  //             {
  //               ...data.routerArgs.swapTokenInfo,
  //               inputAmount: data.routerArgs.swapTokenInfo.inputAmount,
  //               outputMin: amountOutMin,
  //               outputQuote: simulationResult.expectedOutput,
  //             },
  //             data.routerArgs.pathDefinition,
  //             data.routerArgs.executor,
  //             data.routerArgs.referralCode,
  //           ],
  //         }),
  //       },
  //     }
  //   }

  //   return data
  // }, [
  //   data,
  //   simulationResult?.expectedOutput,
  //   slippage,
  //   fromToken.decimals,
  //   toToken.decimals,
  //   fromTokenPrice,
  //   toTokenPrice,
  // ])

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
    data,
    gasEstimation,
    isParamsChangedFetching,
  }
}
