import { getTokenList } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { DEFAULT_BALANCE_DATA } from '@/lib/constants'
import type { PriceData } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'

type useTokenListResult = {
  tokens: (Token & PriceData)[]
  isFetching: boolean
  errors: Error[] | null
}

export const useFetchTokenList = (): useTokenListResult => {
  const setTokenList = useOBStore.use.setTokenList()
  const userTokens = useOBPersistedStore.use.userTokens()

  const {
    data: fetchedTokens,
    isFetching,
    error: getTokenListError,
  } = useQuery({
    queryKey: ['getTokenList'],
    queryFn: () => getTokenList(),
  })

  // filter duplicates
  const tokens = useMemo(
    () =>
      (fetchedTokens || [])
        .filter(
          (token, index, self) =>
            self.findIndex((t) => isEqualAddress(t.address, token.address)) ===
            index,
        )
        .map((token) => ({ ...token, ...DEFAULT_BALANCE_DATA })),
    [fetchedTokens],
  )

  // set final tokens list to store
  useEffect(() => {
    setTokenList([...tokens, ...userTokens])
  }, [tokens, setTokenList, userTokens])
  // set final tokens list to store end

  const errors = useMemo(
    () => (getTokenListError === null ? [] : [getTokenListError]),
    [getTokenListError],
  )

  useToastMessages({
    type: 'apiError',
    errors: errors,
  })

  return {
    tokens,
    isFetching,
    errors,
  }
}
