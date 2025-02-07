import { type GasFees, useOBStore } from '@/store/store'
import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useBlock, useChainId } from 'wagmi'
import type { ChainId } from '../../../../packages/sushi/dist/chain/constants'

const useEstimateGasFees = () => {
  const chainId = useChainId()
  const block = useBlock()

  const setGasFees = useOBStore.use.setGasFees()

  const query = useQuery({
    queryKey: [
      'use-estimate-gas-fees',
      { blockNumber: block.data?.number.toString(), chainId },
    ],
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
    enabled: Boolean(chainId && block?.data?.number),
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
