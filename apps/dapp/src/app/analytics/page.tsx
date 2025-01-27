'use client'
import AppAnalytis from '@/app/analytics/app-analytics/app-analytis'
import { ANALYTICS_PAGE_TABS } from '@/app/analytics/constant'
import OogaBucksAnalytics from '@/app/analytics/oogabucks-analytics/ooga-bucks-analytics'
import PatternLayout from '@/components/layouts/pattern-layout'
import ObTabs from '@/components/ob-tabs/ob-tabs'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useState } from 'react'

const Page = () => {
  useFetchTokenList({})
  const [currentTab, setCurrentTab] = useState(ANALYTICS_PAGE_TABS[0].value)

  return (
    <PatternLayout>
      <div className="flex flex-col gap-4 py-12 max-w-[1280px] w-full px-4 lg:m-4 lg:px-0 min-h-[75vh]">
        <div className="flex flex-row justify-start">
          <ObTabs
            activeTab={currentTab}
            tabs={ANALYTICS_PAGE_TABS}
            handleTabChange={setCurrentTab}
            containerClasses="border-none bg-black w-fit-content"
            buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
            nameClasses="text-[13px] font-medium"
          />
        </div>
        {currentTab === ANALYTICS_PAGE_TABS[0].value && <AppAnalytis />}
        {currentTab === ANALYTICS_PAGE_TABS[1].value && <OogaBucksAnalytics />}
      </div>
    </PatternLayout>
  )
}

export default Page
