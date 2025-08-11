import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { formatEther } from 'viem'
import { getPriceGasData } from '@/api/ob-api/ob-api'
import { TRADE_DATA_POLLING_INTERVAL } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useNativePrice } from './use-native-price'

export const useEstimateGasCost = (gasCost: bigint | undefined) => {
  const { chainIdKey } = useObConfig()
  const { nativePrice, isFetching: isBeraPriceFetching } = useNativePrice()

  const { data, error, isFetching } = useQuery({
    queryKey: ['GasFeesQueryKey', chainIdKey],
    queryFn: () => getPriceGasData(chainIdKey),
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  const estimatedGasCost = useMemo(() => {
    if (!gasCost || !data || !nativePrice) return undefined
    return Number(formatEther(gasCost * BigInt(data.gasPrice))) * nativePrice
  }, [gasCost, data, nativePrice])

  const estimatedGasAmount = useMemo(() => {
    if (error || !gasCost || !estimatedGasCost) return undefined
    return gasCost
  }, [gasCost, estimatedGasCost, error])

  return {
    estimatedGasCost,
    estimatedGasAmount,
    isFetching: isBeraPriceFetching || isFetching,
    error,
  }
}
