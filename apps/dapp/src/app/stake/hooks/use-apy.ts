import { getAPY } from '@/api/ob-api/ob-api'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export const useAPY = () => {
  const { data, isFetching, error } = useQuery({
    queryKey: ['getAPY'],
    queryFn: () => getAPY(),
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return {
    apy: useMemo(() => data, [data]),
    isFetching,
  }
}
