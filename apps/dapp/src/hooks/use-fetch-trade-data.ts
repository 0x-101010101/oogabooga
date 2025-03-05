import { getTradeData } from '@/api/ob-api/ob-api'
import type { GetTradeDataParams } from '@/api/ob-api/types'
import { ROUTE_UNDEFINED_MESSAGE } from '@/components/token-route/constant'
import { IS_DEV_ENV } from '@/config/env'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useSwapFormContext } from '@/hooks/use-swap-form-context'
import { DEFAULT_SIMULATION_ADDRESS } from '@/lib/constants'
import { mapData } from '@/lib/swap'
import { isBerachainMainnet, isEqualAddress } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { parseUnits } from 'viem'

const TRADE_DATA_POLLING_INTERVAL = 6000

export const useFetchTradeData = () => {
  const swapForm = useSwapFormContext()

  const [isParamsChangedFetching, setIsParamsChangedFetching] = useState(false)

  const { address, chainId, chainIdKey } = useObConfig()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const liquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const allLiquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const slippage = useOBPersistedStore.use.slippage()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')
  const fromTokenAddress = fromToken.address
  const toTokenAddress = toToken.address

  const debouncedFromTokenAmount = useDebouncedValue(fromTokenAmount, 250)
  const debouncedSlippage = useDebouncedValue(Number(slippage))
  const debouncedLiquidityProviders = useDebouncedValue(liquidityProviders)

  const isFrozenTradeData = useOBStore.use.isFrozenTradeData()

  const tokenAmount = useMemo(
    () =>
      String(parseUnits(debouncedFromTokenAmount ?? '0', fromToken.decimals)),
    [debouncedFromTokenAmount, fromToken.decimals],
  )

  const params: GetTradeDataParams = useMemo(
    () => ({
      tokenIn: fromTokenAddress,
      tokenOut: toTokenAddress,
      amount: tokenAmount,
      maxSlippage: debouncedSlippage / 100,
      to: address ?? DEFAULT_SIMULATION_ADDRESS,
      liquidityProviders:
        debouncedLiquidityProviders.length === allLiquidityProviders.length
          ? undefined
          : debouncedLiquidityProviders,
    }),
    [
      fromTokenAddress,
      toTokenAddress,
      tokenAmount,
      debouncedSlippage,
      address,
      debouncedLiquidityProviders,
      allLiquidityProviders.length,
    ],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (params.amount !== '0' && data?.status !== ROUTE_UNDEFINED_MESSAGE) {
      setIsParamsChangedFetching(true)
    }
  }, [params, fromTokenAmount])

  const enabled = useMemo(
    () => !!Number(debouncedFromTokenAmount) && !!debouncedSlippage,
    [debouncedFromTokenAmount, debouncedSlippage],
  )

  const { isFetching, error, data, isLoading, refetch } = useQuery({
    queryKey: ['TradeDataQueryKey', chainIdKey],
    queryFn: () => getTradeData(chainIdKey, params),
    enabled:
      (IS_DEV_ENV
        ? enabled
        : (isBerachainMainnet(chainId) || !chainId) && enabled) &&
      !isFrozenTradeData &&
      tokenAmount !== '0',
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (tokenAmount !== '0') refetch()
  }, [params])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setIsParamsChangedFetching(false)
  }, [data])

  const { showErrorToast } = useErrorToast()
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (error) {
      showErrorToast(
        error.message,
        'error',
        undefined,
        'Fetching trade data error',
      )
    }
  }, [error])

  return {
    data: mapData(data),
    isTradeDataRequestFetching: isFetching,
    isFetching:
      isFetching ||
      (data?.status !== 'NoWay' &&
        (!isEqualAddress(
          fromToken.address,
          data?.tokens[data?.tokenFrom]?.address,
        ) ||
          !isEqualAddress(
            toToken.address,
            data?.tokens[data?.tokenTo]?.address,
          ))),
    isLoading,
    isParamsChangedFetching,
    error,
  }
}
