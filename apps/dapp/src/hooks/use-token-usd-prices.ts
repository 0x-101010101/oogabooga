import { toLowerCaseAddress } from '@oogabooga/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { getTokenPrices } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray, getNonNativeTokenAddress } from '@/lib/utils'

export const useTokenUsdPrices = <T extends Token[]>(tokens: T) => {
  const { chainId } = useObConfig()
  const { isFetching, error, data } = useQuery({
    queryKey: ['getTokenPrices'],
    queryFn: () => getTokenPrices(chainId ?? DEFAULT_CHAIN_ID),
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  const prices = useMemo(() => {
    if (!data) return undefined

    return getPrices(tokens, data)
  }, [data, tokens])

  function getPrices(
    arr: T,
    prices: NonNullable<typeof data>,
  ): {
    [K in keyof T]: number | undefined
  } {
    return arr.map(
      (x) =>
        prices[
          toLowerCaseAddress(
            getNonNativeTokenAddress(x, chainId ?? DEFAULT_CHAIN_ID),
          )
        ],
    ) as {
      [K in keyof T]: number | undefined
    }
  }

  const errors = useMemo(() => getErrorArray(error), [error])
  useToastMessages({ type: 'apiError', errors })

  return { isFetching, error, prices }
}
