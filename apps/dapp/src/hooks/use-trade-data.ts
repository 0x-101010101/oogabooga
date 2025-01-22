import { useEstimateGasCost } from '@/hooks/use-estimate-gas-cost'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { TRADING_LEDGER_ABI } from '@/lib/abi/trading-ledger-abi'
import { getTxnArgsWithMinOutput } from '@/lib/swap'
import { formatBigIntTokenAmount, getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo } from 'react'
import { encodeFunctionData } from 'viem'
import { useAccount, useSimulateContract } from 'wagmi'
import { useFetchTradeData } from './use-fetch-trade-data'
import { useTokenUsdPrices } from './use-token-usd-prices'

export type TradeData = ReturnType<typeof useTradeData>['data']

type UseTradeDataParams = {
  isTradingCompetition?: boolean
}

export const useTradeData = ({ isTradingCompetition }: UseTradeDataParams) => {
  const { address, chainId } = useAccount()
  const setRouteData = useOBStore.use.setRouteData()

  const swapForm = useSwapFormContext()
  const slippage = swapForm.watch('slippage')

  const { data, isFetching, error, isLoading, isParamsChangedFetching } =
    useFetchTradeData({ isTradingCompetition })

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const {
    prices: [fromTokenPrice, toTokenPrice] = [],
  } = useTokenUsdPrices([fromToken, toToken] as const)

  // Simulate amount output non competition
  const { data: nonCompetitionExpectedOutput } = useSimulateContract(
    data?.hasExecutionArgs
      ? {
          address: data.routerAddr,
          abi: ObRouterAbi,
          functionName: 'swap',
          args: getTxnArgsWithMinOutput(data),
          value: data.routerArgs.value ?? 0n,
          query: {
            enabled:
              data.status === 'Success' &&
              !!address &&
              !!chainId &&
              !isFetching &&
              !isTradingCompetition,
          },
        }
      : {},
  )

  // Simulate amount output competition
  const { data: competitionExpectedOutput } = useSimulateContract(
    data?.hasExecutionArgs
      ? {
          address: data.routerAddr,
          abi: TRADING_LEDGER_ABI,
          functionName: 'swap',
          args: getTxnArgsWithMinOutput(data),
          query: {
            enabled:
              data.status === 'Success' &&
              !!address &&
              !!chainId &&
              !isFetching &&
              isTradingCompetition,
          },
        }
      : {},
  )

  const expectedOutput = isTradingCompetition
    ? competitionExpectedOutput
    : nonCompetitionExpectedOutput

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
          : ((expectedOutput.result ?? 0n) *
              BigInt((100 - slippage) * 10_000)) /
            1_000_000n

      let priceImpact = data.priceImpact
      let amountOutFee = data.amountOutFee

      if (expectedOutput.result !== data.assumedAmountOut) {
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
              formatBigIntTokenAmount(expectedOutput.result, toToken.decimals),
            ) * toTokenPrice
          priceImpact = (tokenInTotal - tokenOutTotal) / tokenInTotal
        }
        // Recalculate fees based on initial ratio
        if (data.amountOutFee > 0n) {
          amountOutFee =
            (expectedOutput.result * data.amountOutFee) / data.assumedAmountOut
        }
      }

      return {
        ...data,
        assumedAmountOut: expectedOutput.result,
        amountOutFee,
        priceImpact,
        routerArgs: {
          ...data?.routerArgs,
          swapTokenInfo: {
            ...data.routerArgs.swapTokenInfo,
            outputMin: amountOutMin,
            outputQuote: expectedOutput.result,
          },
          txdata: encodeFunctionData({
            abi: isTradingCompetition ? TRADING_LEDGER_ABI : ObRouterAbi,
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
  }, [
    data,
    expectedOutput,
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

  const gasEstimation = useEstimateGasCost(data, isTradingCompetition)

  return {
    isLoading,
    isFetching,
    error,
    data: tradeData,
    gasEstimation,
    isParamsChangedFetching,
  }
}
