import { getUserTgeRewardData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useQuery } from '@tanstack/react-query'

export const useTgeUserRewrad = () => {
  const { address, chainId } = useObConfig()

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['TgeUserReward', address, chainId],
    queryFn: async () => {
      if (!chainId || !address) return undefined
      return await getUserTgeRewardData(chainId, address)
    },
    enabled: !!(chainId && address),
  })

  return { data, error, isFetching, refetch }
}
