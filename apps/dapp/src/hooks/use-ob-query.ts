import { type QueryFunction, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'

type UseObQueryProps<T> = {
  queryFn: QueryFunction<T, string[], never>
  enabled?: boolean
  queryKey: string
}

export const useObQuery = <T>({
  queryFn,
  enabled,
  queryKey,
}: UseObQueryProps<T>) => {
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: [queryKey],
    queryFn,
    enabled: enabled ?? true,
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return {
    data,
    isFetching,
    error,
    refetch,
  }
}
