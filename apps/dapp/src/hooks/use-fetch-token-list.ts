import { getTokenList } from '@/api/ob-api/ob-api'
import type { Token } from '@/api/ob-api/types'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { DEFAULT_BALANCE_DATA } from '@/lib/constants'
import type { PriceData } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { ClientService } from '@oogabooga/token-list-api/types'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'

type useTokenListResult = {
  tokens: (Token & PriceData)[]
  isFetching: boolean
  errors: Error[] | null
}

export const useFetchTokenList = ({
  client = ClientService.SWAP,
}: { client?: ClientService }): useTokenListResult => {
  const setTokenList = useOBStore.use.setTokenList()
  const userTokens = useOBPersistedStore.use.userTokens()
  const removeMainListDuplicates =
    useOBPersistedStore.use.removeMainListDuplicates()

  const { chainId } = useObConfig()
  const {
    data: fetchedTokens,
    isFetching,
    error: getTokenListError,
  } = useQuery({
    queryKey: ['getTokenList', chainId, client],
    queryFn: () => getTokenList(chainId ?? DEFAULT_CHAIN_ID, client),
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setTokenList([...tokens, ...userTokens])
  }, [tokens, userTokens])
  // set final tokens list to store end

  // remove duplicates from user tokens
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    removeMainListDuplicates(tokens)
  }, [tokens])
  // remove duplicates from user tokens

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
    isFetching: isFetching,
    errors,
  }
}
