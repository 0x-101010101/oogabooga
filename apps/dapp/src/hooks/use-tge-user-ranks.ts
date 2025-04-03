import { getTgeRankData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useQuery } from '@tanstack/react-query'

export const useTgeUserRanks = () => {
  const { chainId } = useObConfig()

  const { data, error, isFetching } = useQuery({
    queryKey: ['TgeUserRank', chainId],
    queryFn: async () => {
      if (!chainId) return undefined
      return await getTgeRankData(chainId)
    },
    enabled: !!chainId,
  })

  return { data, error, isFetching }
}
