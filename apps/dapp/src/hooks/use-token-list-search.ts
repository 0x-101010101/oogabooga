import type { Tag, Token } from '@/api/ob-api/types'
import useDebouncedValue from '@/hooks/use-debounced-value'
import type { PriceData } from '@/lib/types'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'

type DefaultTag = 'all'
const DEFAULT_TAG: DefaultTag = 'all'

export const useTokenListSearch = () => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()

  const tokens = useOBStore.use.tokenList()

  const [searchTokenQuery, setSearchTokenQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchTokenQuery)

  const [searchTokens, setSearchTokens] = useState<(Token & PriceData)[]>([])

  const [tags, setTags] = useState<(Tag | DefaultTag)[]>([])
  const [activeTag, setActiveTag] = useState<Tag | DefaultTag>(DEFAULT_TAG)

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
