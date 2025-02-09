import { IS_DEV_ENV } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { isBerachainMainnet } from '@/lib/utils'
import { type GasFees, useOBStore } from '@/store/store'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { ChainId } from '../../../../packages/sushi/dist/chain/constants'

const useEstimateGasFees = () => {
  const { chainId } = useObConfig()
  const setGasFees = useOBStore.use.setGasFees()

  const query = useQuery({
    queryKey: ['use-estimate-gas-fees', chainId],
    queryFn: async () => {
      try {
        return await Eip1559GasEstimator.estimateFees({
          chainId: chainId as ChainId,
        })
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.warn('[useEstimateGasFees]: Error fetching gas prices:', error)
        return undefined
      }
    },
    enabled: IS_DEV_ENV ? !!chainId : isBerachainMainnet(chainId),
    refetchOnWindowFocus: false,
    retry: 3,
    refetchInterval: 6000,
  })

  const { data } = query

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!data) return

    setGasFees(data.gasPrices as GasFees)
  }, [data])
}

export default useEstimateGasFees
