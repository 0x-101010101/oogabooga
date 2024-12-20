import { getTokenPrices } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray, getNonNativeTokenAddress } from '@/lib/utils'
import { toLowerCaseAddress } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

type UseTokenPricesResult = {
  prices: (number | undefined)[] | undefined
  isFetching: boolean
  error: Error | null
}

export const useTokenUsdPrices = (tokens: Token[]): UseTokenPricesResult => {
  const { chainId } = useObConfig()
  const { isFetching, error, data } = useQuery({
    queryKey: ['getTokenPrices', chainId],
    queryFn: () => getTokenPrices(chainId!),
    enabled: !!chainId,
  })

  const prices = useMemo(() => {
    const tokensNonNative = tokens.map((token) =>
      toLowerCaseAddress(getNonNativeTokenAddress(token, chainId) ?? ''),
    )

    if (!data) return undefined

    return tokensNonNative.map<number | undefined>((token) => data[token])
  }, [data, tokens, chainId])

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { isFetching, error, prices }
}
