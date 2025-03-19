import { getPriceGasData } from '@/api/ob-api/ob-api'
import { TRADE_DATA_POLLING_INTERVAL } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { calculateGasMargin } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { formatEther } from 'viem'
import { useBeraPrice } from './use-bera-price'

export const useEstimateGasCost = (gasCost: bigint | undefined) => {
  const { chainIdKey } = useObConfig()
  const { beraPrice, isFetching: isBeraPriceFetching } = useBeraPrice()

  const { data, error, isFetching } = useQuery({
    queryKey: ['GasFeesQueryKey', chainIdKey],
    queryFn: () => getPriceGasData(chainIdKey),
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  })

  const estimatedGasCost = useMemo(() => {
    if (!gasCost || !data || !beraPrice) return undefined
    return Number(formatEther(gasCost * BigInt(data.gasPrice))) * beraPrice
  }, [gasCost, data, beraPrice])

  const estimatedGasAmount = useMemo(() => {
    if (error || !gasCost || !estimatedGasCost) return undefined
    return BigInt(calculateGasMargin(Number(gasCost), 30))
  }, [gasCost, estimatedGasCost, error])

  return {
    estimatedGasCost,
    estimatedGasAmount,
    isFetching: isBeraPriceFetching || isFetching,
    error,
  }
}
