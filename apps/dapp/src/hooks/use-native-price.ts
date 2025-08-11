import { toLowerCaseAddress } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { getTokenPrices } from '@/api/ob-api/ob-api'
import {
  DEFAULT_CHAIN_ID,
  type SupportedChainIds,
  WRAPPED_NATIVE_TOKEN_ADDRESS,
} from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'

export const useNativePrice = () => {
  const { chainId } = useObConfig()

  const currentChainId = (chainId ?? DEFAULT_CHAIN_ID) as SupportedChainIds
  const { data, isFetching, error } = useQuery({
    queryKey: ['getTokenPrices'],
    queryFn: () => getTokenPrices(currentChainId ?? DEFAULT_CHAIN_ID),
    refetchInterval: 6000,
  })

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  const currentBeraAddress = toLowerCaseAddress(
    WRAPPED_NATIVE_TOKEN_ADDRESS[currentChainId],
  )

  return {
    nativePrice: useMemo(
      () =>
        // @ts-ignore
        currentBeraAddress ? data?.[currentBeraAddress] : undefined,
      [data, currentBeraAddress],
    ),
    isFetching,
  }
}
