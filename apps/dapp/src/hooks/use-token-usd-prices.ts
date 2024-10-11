import { getTokenPrices } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { DEFAULT_CHAIN_ID } from '@/lib/constants'
import { getErrorArray, getNonNativeTokenAddress } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/utils/src/data-structures/utils'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

type UseTokenPricesResult = {
  prices: (number | undefined)[] | undefined
  isFetching: boolean
  error: Error | null
}

export const useTokenUsdPrices = (tokens: Token[]): UseTokenPricesResult => {
  const { isFetching, error, data } = useQuery({
    queryKey: ['getTokenPrices'],
    queryFn: () => getTokenPrices(DEFAULT_CHAIN_ID),
  })

  const prices = useMemo(() => {
    const tokensNonNative = tokens.map((token) =>
      toLowerCaseAddress(getNonNativeTokenAddress(token)),
    )

    if (!data) return undefined

    return tokensNonNative.map<number | undefined>((token) => data[token])
  }, [data, tokens])

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { isFetching, error, prices }
}
