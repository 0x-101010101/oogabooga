'use client'
import { HISTORY_TABLE_TABS } from '@/app/explorer/constant'
import ExplorerFilters from '@/app/explorer/explorer-filters/explorer-filters'
import TxTable from '@/app/explorer/tx-table/tx-table'
import PatternLayout from '@/components/layouts/pattern-layout'
import ObCard from '@/components/ob-card/ob-card'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useState } from 'react'
import * as React from 'react'
import { isHash } from 'viem'

const Page = () => {
  useFetchTokenList({})

  const [currentTab, setCurrentTab] = useState(HISTORY_TABLE_TABS[0].value)

  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 500)
  const isSearchStringHash = isHash(debouncedSearchQuery)

  const [filterToken, setFilterToken] = React.useState('')

  return (
    <PatternLayout>
      <div className="flex flex-col max-w-[1200px] w-full gap-2 my-2 sm:my-4 mx-4 xl:mx-0">
        <ExplorerFilters
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterToken={filterToken}
          setFilterToken={setFilterToken}
        />
        <ObCard
          containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 max-h-[60vh] h-[60vh] overflow-y-auto sankey-scrollbar"
          contentClasses="pb-2 border-none h-full pr-2!"
          content={
            <TxTable
              currentTab={currentTab}
              hash={isSearchStringHash ? debouncedSearchQuery : undefined}
              filterToken={filterToken}
            />
          }
        />
      </div>
    </PatternLayout>
  )
}

export default Page
