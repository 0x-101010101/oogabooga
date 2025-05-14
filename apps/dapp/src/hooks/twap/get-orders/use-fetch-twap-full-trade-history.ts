import { getTwapUserFullTradeHistoryData } from '@/api/ob-api/ob-api'
import { IS_DEV_ENV } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { getBrahmaRegistryId } from '@oogabooga/twap'
import { useQuery } from '@tanstack/react-query'

export const useFetchTwapFullTradeHistory = () => {
  const { chainId, address } = useObConfig()

  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['TwapUserFullTradeHistory', chainId, address],
    queryFn: async () => {
      if (!chainId || !address) return undefined
      return await getTwapUserFullTradeHistoryData(
        address,
        getBrahmaRegistryId(!IS_DEV_ENV),
        chainId,
      )
    },
    refetchInterval: 5000,
    // placeholderData: (previousData) => previousData,
    enabled: !!(chainId && address),
  })

  return { data, error, isFetching, refetch }
}
