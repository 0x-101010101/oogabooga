import { useOBStore } from '@/store/store'
import { useMemo } from 'react'

export const useTokenIcons = () => {
  const tokensData = useOBStore.use.tokenList()
  const disabledCompetitionTokenList =
    useOBStore.use.disabledCompetitionTokenList()

  const data = useMemo(
    () =>
      [...tokensData, ...disabledCompetitionTokenList]
        ?.filter((token) => token.tokenURI)
        .map((token) => ({
          name: token.name,
          symbol: token.symbol,
          iconUrl: token.tokenURI,
          address: token.address,
        })) ?? [],
    [tokensData, disabledCompetitionTokenList],
  )

  return { data }
}
