import { IS_DEV_ENV } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { isBerachainMainnet } from '@/lib/utils'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import { usePublicClient } from 'wagmi'

const useGasFeeHistory = () => {
  const { chainId } = useObConfig()
  const publicClient = usePublicClient()

  return useQuery({
    queryKey: ['use-estimate-gas-fee-history', chainId],
    queryFn: async () => {
      const [error, data] = await Eip1559GasEstimator.fetchFeeData(
        publicClient,
        chainId,
      )
      return error ? undefined : data
    },
    enabled: IS_DEV_ENV ? !!chainId : isBerachainMainnet(chainId),
    refetchOnWindowFocus: false,
    retry: 3,
    refetchInterval: 6000,
  })
}

export default useGasFeeHistory
