import { getTokenPrices } from '@/api/ob-api/ob-api'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { DEFAULT_CHAIN_ID, WRAPPED_NATIVE_TOKEN_ADDRESS } from '@/lib/constants'
import { getErrorArray } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export const useBeraPrice = () => {
  const { data, isFetching, error } = useQuery({
    queryKey: ['getTokenPrices'],
    queryFn: () => getTokenPrices(DEFAULT_CHAIN_ID),
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return {
    beraPrice: useMemo(
      () => data?.[toLowerCaseAddress(WRAPPED_NATIVE_TOKEN_ADDRESS)],
      [data],
    ),
    isFetching,
  }
}
