import { IS_DEV_ENV } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { getTxnArgsWithMinOutput, isSpecialToken } from '@/lib/swap'
import {
  formatBigIntTokenAmount,
  getErrorArray,
  isBerachainMainnet,
} from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { encodeFunctionData, hexToBigInt } from 'viem'
import { useAccount, usePublicClient } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'
import { useTokenUsdPrices } from './use-token-usd-prices'

export type TradeData = ReturnType<typeof useTradeData>['data']

export const useTradeData = () => {
  const { address } = useAccount()
  const { chainId } = useObConfig()
  const setRouteData = useOBStore.use.setRouteData()
  const queryClient = useQueryClient()
  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const slippage = useOBPersistedStore.use.slippage()

  const {
    data,
    isFetching,
    error,
    isLoading,
    isParamsChangedFetching,
    isTradeDataRequestFetching,
  } = useFetchTradeData()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const client = usePublicClient()

  // special tokens simulation logic start
  const isSpecialTokens = useMemo(() => {
    if (!chainId || !data) return false

    return (
      isSpecialToken(chainId, data.tokens[data.tokenTo].address) ||
      isSpecialToken(chainId, data.tokens[data.tokenFrom].address)
    )
  }, [chainId, data])

  const {
    prices: [fromTokenPrice, toTokenPrice] = [],
  } = useTokenUsdPrices([fromToken, toToken] as const)

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId && isSpecialTokens,
  })

  const isEnoughSpecialTokenBalance = useMemo(() => {
    if (!data?.hasExecutionArgs) return false

    return (
      Number(
        formatBigIntTokenAmount(
          fromTokenBalance?.value ?? 0n,
          fromTokenBalance?.decimals ?? 18,
        ),
      ) >=
      Number(
        formatBigIntTokenAmount(
          data?.routerArgs.swapTokenInfo.inputAmount,
          fromToken.decimals,
        ),
      )
    )
  }, [fromTokenBalance, data, fromToken])

  const { isSufficientAllowance } = useAllowance({
    token: fromToken,
    contractAddress: data?.hasExecutionArgs ? data.routerAddr : undefined,
    amount: data?.hasExecutionArgs
      ? (data.routerArgs.swapTokenInfo.inputAmount ?? 0n)
      : 0n,
    enabled:
      !!chainId &&
      isSpecialTokens &&
      isEnoughSpecialTokenBalance &&
      data?.hasExecutionArgs,
  })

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
                from: address,
                value: data.routerArgs.value ?? 0n,
                abi: ObRouterAbi,
                functionName: 'swap',
                args: getTxnArgsWithMinOutput(data),
              },
            ],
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
      isSufficientAllowance &&
      isEnoughSpecialTokenBalance &&
      isSpecialTokens &&
      !isFrozenTradeData &&
      data?.status === 'Success' &&
      !isFetching &&
      !!chainId &&
      (IS_DEV_ENV ? true : isBerachainMainnet(chainId)),
  })
  // special tokens simulation logic end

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

  const tradeDataFetchingError = useMemo(
    () => (error ? [error] : null),
    [error],
  )
  useToastMessages({ type: 'apiError', errors: tradeDataFetchingError })

  const gasEstimation = useEstimateGasCost(
    data,
    isSpecialTokens ? simulationResult?.gasUsed : BigInt(data?.gasSpent ?? 0),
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
