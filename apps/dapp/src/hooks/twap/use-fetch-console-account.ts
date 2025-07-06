import { useQuery } from '@tanstack/react-query'
import type { Address } from 'viem'
import { getTwapAccountData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'

export const useFetchTwapConsoleAccount = (feeToken: Address) => {
  const { chainId, address } = useObConfig()

  const { data, error, isFetching, isFetched, refetch } = useQuery({
    queryKey: ['TwapUserConsoleAccount', chainId, address, feeToken],
    queryFn: async () => {
      if (!chainId || !address || !feeToken) return undefined
      return await getTwapAccountData(address, chainId, feeToken)
    },
    enabled: !!(chainId && address && feeToken),
    staleTime: 1000 * 60,
  })

  return {
    twapAccount: data,
    error,
    isAccountFetching: isFetching,
    isAccountFetched: isFetched,
    refetchTwapAccount: refetch,
  }
}
