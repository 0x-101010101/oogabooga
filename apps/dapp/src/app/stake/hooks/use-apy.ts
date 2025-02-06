import { getAPY } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray, isBerachainMainnet } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export const useAPY = () => {
  const { chainId } = useObConfig()
  const { data, isFetching, error } = useQuery({
    queryKey: ['getAPY', chainId],
    queryFn: () => getAPY(chainId!),
    enabled: !!chainId && !isBerachainMainnet(chainId),
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return {
    apy: useMemo(() => data, [data]),
    isFetching,
  }
}
