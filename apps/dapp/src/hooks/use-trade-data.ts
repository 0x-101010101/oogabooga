import { IS_DEV_ENV } from '@/config/env'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { getTxnArgsWithMinOutput, isSpecialToken } from '@/lib/swap'
import {
  formatBigIntTokenAmount,
  getErrorArray,
  isBerachainMainnet,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { encodeFunctionData, hexToBigInt } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'
import { useSwapFormContext } from './use-swap-form-context'
import { useTokenUsdPrices } from './use-token-usd-prices'

export type TradeData = ReturnType<typeof useTradeData>['data']

export const useTradeData = () => {
  const { address } = useAccount()
  const { chainId } = useObConfig()
  const setRouteData = useOBStore.use.setRouteData()
  const queryClient = useQueryClient()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')

  const isSimulationFailed = useOBStore.use.isSimulationFailed()
  const setIsSimulationFailed = useOBStore.use.setIsSimulationFailed()

  const { data, isFetching, error, isLoading, isParamsChangedFetching } =
    useFetchTradeData()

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
      const call =
        chainId &&
        (isSpecialToken(chainId, data.tokens[data.tokenTo].address) ||
          isSpecialToken(chainId, data.tokens[data.tokenFrom].address))
          ? {
              to: data.routerAddr,
              from: address,
              value: data.routerArgs.value ?? 0n,

              abi: ObRouterAbi,
              functionName: 'swap',
              args: getTxnArgsWithMinOutput(data),
            }
          : {
              to: data.routerAddr,
              from: address,
              value: data.routerArgs.value ?? 0n,

              data: data.routerArgs.txdata,
            }
      const res = await client?.simulate({
        blocks: [
          {
            calls: [call],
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
        setIsSimulationFailed(true)
        // Refresh again if the simulation fails
        queryClient.invalidateQueries({
          queryKey: ['TradeDataQueryKey'],
        })
      } else {
        if (isSimulationFailed) {
          setIsSimulationFailed(false)
        }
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

  const tradeData = useMemo(() => {
    if (
      simulationResult?.expectedOutput &&
      data?.status === 'Success' &&
      data.hasExecutionArgs &&
      chainId &&
      (isSpecialToken(chainId, data.tokens[data.tokenTo].address) ||
        isSpecialToken(chainId, data.tokens[data.tokenFrom].address))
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
    simulationResult?.expectedOutput,
    slippage,
    fromToken.decimals,
    toToken.decimals,
    fromTokenPrice,
    toTokenPrice,
    chainId,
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
