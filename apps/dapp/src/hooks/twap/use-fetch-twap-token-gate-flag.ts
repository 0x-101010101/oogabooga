import { useQuery } from '@tanstack/react-query'
import { getTwapTokenGateOverrideFlag } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'

export const useFetchTwapTokenGateFlag = () => {
  const { chainId } = useObConfig()
  const { data, error } = useQuery({
    queryKey: ['TwapTokenGateFlag', chainId],
    queryFn: async () => {
      return getTwapTokenGateOverrideFlag(chainId ?? 80094)
    },
    initialData: false,
  })

  return { overrideTwapTokenGate: data, error }
}
