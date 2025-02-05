import type { Tag, Token } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { DEFAULT_BALANCE_DATA } from '@/lib/constants'
import type { PriceData } from '@/lib/types'
import { fetchTokenData } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'
import { isAddress } from 'viem'

type DefaultTag = 'all'
const DEFAULT_TAG: DefaultTag = 'all'

type UseTokenListSearchProps = {
  isTradingCompetition?: boolean
}

export const useTokenListSearch = ({
  isTradingCompetition,
}: UseTokenListSearchProps) => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()
  const tokens = useOBStore.use.tokenList()
  const setUserToken = useOBPersistedStore.use.addUserToken()

  const [searchTokenQuery, setSearchTokenQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchTokenQuery)

  const [searchTokens, setSearchTokens] = useState<(Token & PriceData)[]>([])

  const [tags, setTags] = useState<(Tag | DefaultTag)[]>([])
  const [activeTag, setActiveTag] = useState<Tag | DefaultTag>(DEFAULT_TAG)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const query = debouncedSearchQuery?.toLowerCase()

    const filteredTokens = tokens.filter(({ name, symbol, address, tags }) => {
      const matchesQuery = query
        ? [name, symbol, address].some(
            (field) =>
              field?.toLowerCase().includes(query) ||
              (query.length > 20 && address.toLowerCase().includes(query)),
          )
        : true
      const matchesTag = activeTag === DEFAULT_TAG || tags?.includes(activeTag)
      return matchesQuery && matchesTag
    })

    if (
      filteredTokens.length === 0 &&
      isAddress(debouncedSearchQuery) &&
      CONFIG.IS_CUSTOM_TOKENS_AVAILABLE &&
      !isTradingCompetition
    ) {
      fetchTokenData(debouncedSearchQuery).then((tokenData) => {
        if (
          tokenData?.[0].result &&
          tokenData[1].result &&
          tokenData[2].result
        ) {
          const token: Token & PriceData = {
            name: tokenData[0].result,
            symbol: tokenData[1].result,
            address: debouncedSearchQuery,
            decimals: tokenData[2].result ?? 18,
            isNative: false,
            tags: ['custom'],
            tokenURI: undefined,
            ...DEFAULT_BALANCE_DATA,
          }

          setUserToken(token)
          setSearchTokens([token])
        }
      })
    }

    setSearchTokens(filteredTokens)
  }, [tokens, debouncedSearchQuery, activeTag])

  useEffect(() => {
    if (!isSelectTokenDialogOpen) {
      setSearchTokenQuery('')
    }
  }, [isSelectTokenDialogOpen])

  useEffect(() => {
    if (tokens.length === 0) return

    const tags: Tag[] = tokens
      .flatMap((token) => token.tags)
      .filter((tag) => tag !== undefined && tag !== 'featured')

    setTags([...new Set([DEFAULT_TAG, ...tags])])
  }, [tokens])

  return {
    searchTokens,
    searchTokenQuery,
    setSearchTokenQuery,
    tags,
    activeCategory: activeTag,
    setActiveCategory: setActiveTag,
  }
}
