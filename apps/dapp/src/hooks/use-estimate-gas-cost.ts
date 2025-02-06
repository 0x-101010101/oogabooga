import { Eip1559GasEstimator } from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import { useBlock, useChainId } from 'wagmi'

const useEstimateGasFees = () => {
  const chainId = useChainId()
  const block = useBlock()

  const query = useQuery({
    queryKey: [
      'use-estimate-gas-fees',
      { blockNumber: block.data?.number.toString(), chainId },
    ],
    queryFn: async () => {
      try {
        const gasPrices = await Eip1559GasEstimator.estimateFees(chainId)
        if (!gasPrices) {
          throw new Error('[useEstimateGasFees]: Erro fetching gas fees')
        }
        return gasPrices
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error fetching gas prices:', error)
        throw error
      }
    },
    enabled: Boolean(chainId && block?.data?.number),
    refetchOnWindowFocus: false,
    retry: 3,
  })

  return query
}

export default useEstimateGasFees
