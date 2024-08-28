import { useQuery } from '@tanstack/react-query'
import { getTokenPrices } from '@/api/ob-api/ob-api'
import { useMemo } from 'react'
import { DEFAULT_CHAIN_ID, WRAPPED_NATIVE_TOKEN_ADDRESS } from '@/lib/constants'

export const useBeraPrice = () => {
  const { data, isFetching } = useQuery({
    queryKey: ['getBeraPrice'],
    queryFn: () => getTokenPrices(DEFAULT_CHAIN_ID),
  })

  return {
    beraPrice: useMemo(() => data?.[WRAPPED_NATIVE_TOKEN_ADDRESS], [data]),
    isFetching,
  }
}
