import { getTradeData } from '@/api/ob-api/ob-api'
import type { GetTradeDataParams, TradeDataResult } from '@/api/ob-api/types'
import { ROUTE_UNDEFINED_MESSAGE } from '@/components/token-route/constant'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { DEFAULT_CHAIN_ID } from '@/lib/constants'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { type Hex, parseUnits } from 'viem'
import { useAccount } from 'wagmi'

const TRADE_DATA_POLLING_INTERVAL = 3000

export const useFetchTradeData = () => {
  const swapForm = useSwapFormContext()

  const [isParamsChangedFetching, setIsParamsChangedFetching] = useState(false)

  const { address } = useAccount()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const liquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const allLiquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const slippage = swapForm.watch('slippage')
  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const fromTokenAddress = fromToken.address
  const toTokenAddress = toToken.address

  const debouncedFromTokenAmount = useDebouncedValue(fromTokenAmount)
  const debouncedSlippage = useDebouncedValue(slippage)
  const debouncedLiquidityProviders = useDebouncedValue(liquidityProviders)

  const params: GetTradeDataParams = useMemo(
    () => ({
      tokenIn: fromTokenAddress,
      tokenOut: toTokenAddress,
      amount: String(
        parseUnits(debouncedFromTokenAmount ?? '0', fromToken.decimals),
      ),
      maxSlippage: debouncedSlippage / 100,
      to: address,
      liquidityProviders:
        debouncedLiquidityProviders.length === allLiquidityProviders.length
          ? undefined
          : debouncedLiquidityProviders,
    }),
    [
      fromTokenAddress,
      toTokenAddress,
      debouncedFromTokenAmount,
      fromToken.decimals,
      debouncedSlippage,
      address,
      debouncedLiquidityProviders,
      allLiquidityProviders.length,
    ],
  )

  useEffect(() => {
    if (params.amount !== '0' && data?.status !== ROUTE_UNDEFINED_MESSAGE) {
      setIsParamsChangedFetching(true)
    }
  }, [params])

  const enabled = useMemo(
    () => !!Number(debouncedFromTokenAmount) && !!debouncedSlippage,
    [debouncedFromTokenAmount, debouncedSlippage],
  )

  const { isFetching, error, data, isLoading } = useQuery({
    queryKey: ['TradeDataQueryKey'],
    queryFn: () => getTradeData(DEFAULT_CHAIN_ID, params),
    enabled,
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setIsParamsChangedFetching(false)
  }, [data])

  const mapData = (rawData: TradeDataResult | undefined) => {
    if (!rawData || rawData.status === 'NoWay') {
      return
    }

    if (rawData.hasExecutionArgs) {
      return {
        ...rawData,
        assumedAmountOut: BigInt(rawData.assumedAmountOut),
        amountOutFee: BigInt(rawData.amountOutFee),
        routerArgs: {
          ...rawData.routerArgs,
          swapTokenInfo: {
            ...rawData.routerArgs.swapTokenInfo,
            inputAmount: BigInt(rawData.routerArgs.swapTokenInfo.inputAmount),
            outputQuote: BigInt(rawData.routerArgs.swapTokenInfo.outputQuote),
            outputMin: BigInt(rawData.routerArgs.swapTokenInfo.outputMin),
          },
          value: rawData.routerArgs.value
            ? BigInt(rawData.routerArgs.value)
            : undefined,
          pathDefinition: rawData.routerArgs.pathDefinition as Hex,
          txdata: rawData.routerArgs.txdata as Hex,
        },
        route: rawData.route.map((r) => ({
          ...r,
          assumedAmountIn: BigInt(r.assumedAmountIn),
          assumedAmountOut: BigInt(r.assumedAmountOut),
        })),
        competitors: rawData.competitors.map((c) => ({
          ...c,
          amountOut: BigInt(c.amountOut),
        })),
      }
    }

    return {
      ...rawData,
      assumedAmountOut: BigInt(rawData.assumedAmountOut),
      amountOutFee: BigInt(rawData.amountOutFee),
      route: rawData.route.map((r) => ({
        ...r,
        assumedAmountIn: BigInt(r.assumedAmountIn),
        assumedAmountOut: BigInt(r.assumedAmountOut),
      })),
      competitors: rawData.competitors.map((c) => ({
        ...c,
        amountOut: BigInt(c.amountOut),
      })),
    }
  }

  return {
    data: mapData(data),
    isFetching,
    isLoading,
    isParamsChangedFetching,
    error,
  }
}
