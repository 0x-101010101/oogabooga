'use client'
import { HISTORY_TABLE_TABS } from '@/app/explorer/constant'
import TxTable from '@/app/explorer/tx-table/tx-table'
import PatternLayout from '@/components/layouts/pattern-layout'
import ObCard from '@/components/ob-card/ob-card'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { Input } from '@/components/ui/input'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import Image from 'next/image'
import { useState } from 'react'
import { isHash } from 'viem'

const Page = () => {
  useFetchTokenList({})

  const [currentTab, setCurrentTab] = useState(HISTORY_TABLE_TABS[0].value)

  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 500)
  const isSearchStringHash = isHash(debouncedSearchQuery)

  return (
    <PatternLayout>
      <div className="flex flex-col max-w-[1200px] w-full gap-2 my-2 sm:my-4 mx-4 xl:mx-0">
        <div className="flex flex-col w-full justify-between sm:flex-row gap-2">
          <ObTabs
            activeTab={currentTab}
            tabs={HISTORY_TABLE_TABS}
            handleTabChange={setCurrentTab}
            containerClasses="border-none bg-black w-fit-content"
            buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
            nameClasses="text-[13px] font-medium"
          />

          <div className="relative w-full sm:max-w-[300px] lg:max-w-[600px]">
            <Input
              value={searchQuery}
              placeholder="Search by transaction hash"
              className="p-2 h-[40px]  placeholder:text-mainblack-foreground bg-[#262626] rounded-lg border-[#262626] focus:border-mainblack-foreground"
              onInput={(e) => setSearchQuery(e.currentTarget.value)}
              isClear
              icon={
                <Image
                  width={18}
                  height={18}
                  src="/icons/search.svg"
                  alt="Search"
                  className="opacity-60"
                />
              }
            />
          </div>
        </div>
        <ObCard
          containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[1200px] m-0 max-h-[60vh] h-[60vh] overflow-y-auto sankey-scrollbar"
          contentClasses="pb-2 border-none h-full pr-2!"
          content={
            <TxTable
              currentTab={currentTab}
              hash={isSearchStringHash ? debouncedSearchQuery : undefined}
            />
          }
        />
      </div>
    </PatternLayout>
  )
}

export default Page
