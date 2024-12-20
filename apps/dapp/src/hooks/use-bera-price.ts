import { getTokenPrices } from '@/api/ob-api/ob-api'
import { WRAPPED_NATIVE_TOKEN_ADDRESS } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export const useBeraPrice = () => {
  const { chainId } = useObConfig()
  const { data, isFetching, error } = useQuery({
    queryKey: ['getTokenPrices', chainId],
    queryFn: () => getTokenPrices(chainId!),
    enabled: !!chainId,
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return {
    beraPrice: useMemo(
      () =>
        chainId
          ? // @ts-ignore
            data?.[toLowerCaseAddress(WRAPPED_NATIVE_TOKEN_ADDRESS[chainId])]
          : undefined,
      [data, chainId],
    ),
    isFetching,
  }
}
