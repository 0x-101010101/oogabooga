import { getTradeData } from '@/api/ob-api/ob-api'
import type { GetTradeDataParams } from '@/api/ob-api/types'
import { ROUTE_UNDEFINED_MESSAGE } from '@/components/token-route/constant'
import { DEFAULT_CHAIN_ID, IS_DEV_ENV } from '@/config/env'
import useDebouncedValue from '@/hooks/use-debounced-value'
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

const TRADE_DATA_POLLING_INTERVAL = 3000

export const useFetchTradeData = () => {
  const swapForm = useSwapFormContext()

  const [isParamsChangedFetching, setIsParamsChangedFetching] = useState(false)

  const { address, chainId } = useObConfig()

  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  const setIsSimulationFailed = useOBStore.use.setIsSimulationFailed()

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
    setIsSimulationFailed(false)
  }, [
    fromToken.address,
    toToken.address,
    fromTokenAmount,
    slippage,
    liquidityProviders,
  ])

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

  const { isFetching, error, data, isLoading } = useQuery({
    queryKey: ['TradeDataQueryKey', chainId],
    queryFn: () => getTradeData(chainId ?? DEFAULT_CHAIN_ID, params),
    enabled:
      (IS_DEV_ENV
        ? enabled
        : (isBerachainMainnet(chainId) || !chainId) && enabled) &&
      !isFrozenTradeData,
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setIsParamsChangedFetching(false)
  }, [data])

  return {
    data: mapData(data),
    isFetching:
      isFetching ||
      !isEqualAddress(
        fromToken.address,
        data?.status !== 'NoWay'
          ? data?.tokens[data?.tokenFrom]?.address
          : undefined,
      ) ||
      !isEqualAddress(
        toToken.address,
        data?.status !== 'NoWay'
          ? data?.tokens[data?.tokenTo]?.address
          : undefined,
      ),
    isLoading,
    isParamsChangedFetching,
    error,
  }
}
