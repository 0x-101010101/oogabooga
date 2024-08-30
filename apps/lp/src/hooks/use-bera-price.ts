import { getTokenPrices } from '@/api/ob-api/ob-api'
import { WRAPPED_NATIVE_TOKEN_ADDRESS } from '@/lib/constants'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export const useBeraPrice = () => {
  const { data, isFetching } = useQuery({
    queryKey: ['getBeraPrice'],
    queryFn: () => getTokenPrices(),
  })

  return {
    beraPrice: useMemo(() => data?.[WRAPPED_NATIVE_TOKEN_ADDRESS], [data]),
    isFetching,
  }
}
