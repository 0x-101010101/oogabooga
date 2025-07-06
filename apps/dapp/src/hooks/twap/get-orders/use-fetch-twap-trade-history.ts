import { useQuery } from '@tanstack/react-query'
import { getTwapUserTradeHistoryData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'

export const useFetchTwapTradeHistory = (
  subscriptionId: string,
  enabled = false,
) => {
  const { chainId, address } = useObConfig()

  const { data, error, isFetching } = useQuery({
    queryKey: ['TwapUserTradeHistory', chainId, subscriptionId, enabled],
    queryFn: async () => {
      if (!chainId || !address) return undefined
      return await getTwapUserTradeHistoryData(subscriptionId, chainId)
    },
    placeholderData: (prevData) => prevData,
    enabled: enabled && !!(chainId && subscriptionId),
    refetchInterval: 5000,
  })

  return { data, error, isFetching }
}
