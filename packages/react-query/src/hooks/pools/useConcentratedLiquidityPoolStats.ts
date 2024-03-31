import { useQuery } from '@tanstack/react-query'
import { ChainId } from 'sushi/chain'
interface UseConcentratedLiquidityPoolStats {
  chainId: ChainId | undefined
  address: string | undefined
  enabled?: boolean
}

export const useConcentratedLiquidityPoolStats = ({
  chainId: _chainId,
  address,
  enabled = true,
}: UseConcentratedLiquidityPoolStats) => {
  return useQuery({
    queryKey: ['useConcentratedLiquidityPoolStats'],
    queryFn: async () => {
      return {} as any
    },
    refetchInterval: 10000,
    enabled: Boolean(enabled && address),
  })
}
