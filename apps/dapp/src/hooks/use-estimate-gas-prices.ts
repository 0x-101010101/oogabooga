import { IS_DEV_ENV } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { isBerachainMainnet } from '@/lib/utils'
import { type GasFees, useOBStore } from '@/store/store'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import type { ChainId } from '../../../../packages/sushi/dist/chain/constants'

const useEstimateGasFees = () => {
  const { chainId } = useObConfig()
  const setGasFees = useOBStore.use.setGasFees()

  useQuery({
    queryKey: ['use-estimate-gas-fees', chainId],
    queryFn: async () => {
      try {
        const data = await Eip1559GasEstimator.estimateFees({
          chainId: chainId as ChainId,
        })
        if (data) setGasFees(data.gasPrices as GasFees)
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
}

export default useEstimateGasFees
