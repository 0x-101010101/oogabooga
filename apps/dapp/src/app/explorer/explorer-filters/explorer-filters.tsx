import Image from 'next/image'
import { HISTORY_TABLE_TABS } from '@/app/explorer/constant'
import TokenFilter from '@/app/explorer/explorer-filters/token-filter'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { Input } from '@/components/ui/input'

interface ExplorerFiltersProps {
  currentTab: string
  setCurrentTab: (tab: string) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
  filterToken: string
  setFilterToken: (token: string) => void
}

const ExplorerFilters = ({
  currentTab,
  setCurrentTab,
  searchQuery,
  setSearchQuery,
  filterToken,
  setFilterToken,
}: ExplorerFiltersProps) => {
  return (
    <div className="flex flex-col w-full justify-between md:flex-row gap-2">
      <ObTabs
        activeTab={currentTab}
        tabs={HISTORY_TABLE_TABS}
        handleTabChange={setCurrentTab}
        containerClasses="border-none bg-black w-full md:w-fit-content max-h-[42px]"
        buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
        nameClasses="text-[13px] font-medium"
      />

      <div className="flex flex-col md:flex-row gap-2">
        <TokenFilter
          filterToken={filterToken}
          setFilterToken={setFilterToken}
        />
        <div className="relative w-full md:min-w-[300px] md:max-w-[300px] lg:min-w-[500px] lg:max-w-[500px]">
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
    </div>
  )
}

export default ExplorerFilters
