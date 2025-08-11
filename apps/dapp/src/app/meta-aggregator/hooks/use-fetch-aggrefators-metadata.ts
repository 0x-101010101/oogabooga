import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { getAggregators } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import { useOBStore } from '@/store/store'

export const useFetchAggregatorsMetadata = () => {
  const { chainIdKey } = useObConfig()
  const setAggregatorsMeta = useOBStore.use.setAggregatorsMeta()

  const { data, isLoading, error } = useQuery({
    queryKey: ['aggregatorsMetadata'],
    queryFn: () => getAggregators(chainIdKey),
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <no need>
  useEffect(() => {
    if (data) {
      setAggregatorsMeta(data)
    }
  }, [data])

  return {
    aggregatorsMeta: data,
    isLoading,
    error,
  }
}
