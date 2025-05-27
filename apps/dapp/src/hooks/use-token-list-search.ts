import type { Tag, Token } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useObConfig } from '@/hooks/use-ob-config'
import { DEFAULT_BALANCE_DATA } from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { PriceData } from '@/lib/types'
import { fetchTokenData } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'
import { getAddress } from 'viem'

type DefaultTag = 'all'
const DEFAULT_TAG: DefaultTag = 'all'

type useTokenListSearchProps = {
  isTwap: boolean
}

export const useTokenListSearch = ({ isTwap }: useTokenListSearchProps) => {
  const isSelectTokenDialogOpen = useOBStore.use.isSelectTokenDialogOpen()
  const tokens = useOBStore.use.tokenList()
  const setUserToken = useOBPersistedStore.use.addUserToken()

  const { chainId } = useObConfig()

  const [searchTokenQuery, setSearchTokenQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchTokenQuery)

  const [searchTokens, setSearchTokens] = useState<(Token & PriceData)[]>([])

  const [tags, setTags] = useState<(Tag | DefaultTag | string)[]>([])
  const [activeTag, setActiveTag] = useState<Tag | DefaultTag | string>(
    DEFAULT_TAG,
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const query = debouncedSearchQuery?.toLowerCase()

    const filteredTokens = tokens.filter(({ name, symbol, address, tags }) => {
      const matchesQuery =
        query && query.length > 0
          ? [name, symbol, address].some(
              (field) =>
                field?.toLowerCase().includes(query) ||
                (query.length > 20 && address.toLowerCase().includes(query)),
            )
          : true
      // ok to apply `as`, since it is inside an includes check
      const matchesTag =
        activeTag === DEFAULT_TAG || tags?.includes(activeTag as Tag)
      return matchesQuery && matchesTag
    })

    if (
      filteredTokens.length === 0 &&
      CONFIG.IS_CUSTOM_TOKENS_AVAILABLE &&
      query.length === 42 &&
      !isTwap
    ) {
      try {
        const searchAddress = getAddress(debouncedSearchQuery.toLowerCase())

        fetchTokenData(searchAddress, chainId).then((tokenData) => {
          if (
            tokenData?.[0].result &&
            tokenData[1].result &&
            tokenData[2].result
          ) {
            const token: Token & PriceData = {
              name: tokenData[0].result,
              symbol: tokenData[1].result,
              address: searchAddress,
              decimals: tokenData[2].result ?? 18,
              isNative: false,
              tags: ['custom'],
              tokenURI: undefined,
              onTwap: false,
              ...DEFAULT_BALANCE_DATA,
            }

            setUserToken(token)
            setSearchTokens([token])
          }
        })
      } catch (e) {
        logger.error('Failed to fetch custom token data', e)
      }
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

    const tags: (Tag | string)[] = tokens
      .flatMap((token) => token.tags)
      .filter((tag) => tag !== undefined)
      .filter((tag) => tag !== 'featured')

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
