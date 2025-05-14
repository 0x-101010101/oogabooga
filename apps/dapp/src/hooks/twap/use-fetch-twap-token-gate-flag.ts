import { getTwapTokenGateOverrideFlag } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useQuery } from '@tanstack/react-query'

export const useFetchTwapTokenGateFlag = () => {
  const { chainId } = useObConfig()
  const { data, error } = useQuery({
    queryKey: ['TwapTokenGateFlag', chainId],
    queryFn: async () => {
      if (!chainId) return false
      return await getTwapTokenGateOverrideFlag(chainId)
    },
    enabled: !!chainId,
    initialData: true,
  })

  return { overrideTwapTokenGate: data, error }
}
