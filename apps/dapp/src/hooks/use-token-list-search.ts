import useDebouncedValue from '@/hooks/use-debounced-value'
import type { PriceData, Token } from '@/lib/types'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'

export const useTokenListSearch = () => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()

  const tokens = useOBStore.use.tokenList()

  const [searchTokenQuery, setSearchTokenQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchTokenQuery)

  const [searchTokens, setSearchTokens] = useState<(Token & PriceData)[]>([])

  useEffect(() => {
    if (debouncedSearchQuery?.length) {
      const filteredTokens = tokens.filter((token) => {
        return (
          token.name
            .toLowerCase()
            .includes(debouncedSearchQuery.toLowerCase()) ||
          token.symbol
            .toLowerCase()
            .includes(debouncedSearchQuery.toLowerCase()) ||
          (debouncedSearchQuery?.length > 20 &&
            token.address
              .toLowerCase()
              .includes(debouncedSearchQuery.toLowerCase()))
        )
      })
      // for tests: 0xc63FAb87Cb00249190577937Ab6E04dA0AE69633
      // if (isAddress(debouncedSearchQuery) && filteredTokens.length === 0) {
      //   getToken(debouncedSearchQuery, DEFAULT_CHAIN_ID)
      //     .then((token) => {
      //       if (token) {
      //         setSearchTokens([token as Token & PriceData]);
      //       }
      //     })
      //     .catch(() => {
      //       setSearchTokens([]);
      //     });
      // }
      setSearchTokens(filteredTokens)
    } else {
      setSearchTokens(tokens)
    }
  }, [tokens, debouncedSearchQuery])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!isSelectTokenDialogOpen) {
      setSearchTokenQuery('')
    }
  }, [isSelectTokenDialogOpen, setSearchTokenQuery])

  return { searchTokens, searchTokenQuery, setSearchTokenQuery }
}
