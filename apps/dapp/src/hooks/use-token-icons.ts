import { useMemo } from 'react'
import { useOBStore } from '@/store/store'

export const useTokenIcons = () => {
  const tokensData = useOBStore.use.tokenList()

  const data = useMemo(
    () =>
      [...tokensData]
        ?.filter((token) => token.tokenURI)
        .map((token) => ({
          name: token.name,
          symbol: token.symbol,
          iconUrl: token.tokenURI,
          address: token.address,
        })) ?? [],
    [tokensData],
  )

  return { data }
}
