import { getTgeRankData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useQuery } from '@tanstack/react-query'

export const useTgeUserRanks = () => {
  const { chainIdKey } = useObConfig()

  const { data, error, isFetching } = useQuery({
    queryKey: ['TgeUserRank', chainIdKey],
    queryFn: async () => {
      return await getTgeRankData(chainIdKey)
    },
  })

  return { data, error, isFetching }
}
