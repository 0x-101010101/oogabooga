import { getTwapUserAutomationsData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { getBrahmaRegistryId } from '@oogabooga/twap'
import { useQuery } from '@tanstack/react-query'

export const useFetchTwapAutomations = () => {
  const { chainId, address } = useObConfig()

  const { data, error, isFetching, refetch, isLoading } = useQuery({
    queryKey: ['TwapUserAutomations', chainId, address],
    queryFn: async () => {
      if (!chainId || !address) return undefined
      return await getTwapUserAutomationsData(
        address,
        getBrahmaRegistryId(true),
        chainId,
      )
    },
    refetchInterval: 5000,
    enabled: !!(chainId && address),
  })

  return { data, error, isFetching, refetch, isLoading }
}
