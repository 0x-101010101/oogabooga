import { logger } from '@oogabooga/core/logger'
import {} from '@oogabooga/gas-estimator'
import { useQuery } from '@tanstack/react-query'
import { useBlock, useChainId } from 'wagmi'

const useEstimateGasFees = () => {
  const chainId = useChainId()
  const block = useBlock()

  const query = useQuery({
    queryKey: ['use-estimate-gas-fees', { blockNumber: block.data?.number }],
    queryFn: async () => {
      try {
        const gasPrices = await oracle.estimateFees(chainId)
        if (!gasPrices) {
          throw new Error('[useEstimateGasFees]: Erro fetching gas fees')
        }
        return gasPrices
      } catch (error) {
        logger.error('Error fetching gas prices:', error)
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
