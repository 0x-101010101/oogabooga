import { memo } from 'react'
import { useAggregatorsQuote } from '@/app/meta-aggregator/hooks/use-aggregators-quote'
import { useFetchAggregatorsMetadata } from '@/app/meta-aggregator/hooks/use-fetch-aggrefators-metadata'
import { useRemoveOldQuotes } from '@/app/meta-aggregator/hooks/use-remove-old-quotes'

const StreamFetcher = memo(() => {
  useAggregatorsQuote()
  useRemoveOldQuotes()
  useFetchAggregatorsMetadata()
  return null
})

StreamFetcher.displayName = 'StreamFetcher'

export default StreamFetcher
