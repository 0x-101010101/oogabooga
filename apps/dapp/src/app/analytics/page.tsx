'use client'
import AppAnalytis from '@/app/analytics/app-analytics/app-analytis'
import PatternLayout from '@/components/layouts/pattern-layout'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'

const Page = () => {
  useFetchTokenList({})

  return (
    <PatternLayout>
      <div className="flex flex-col gap-4 py-12 max-w-[1280px] w-full px-4 lg:m-4 lg:px-0 min-h-[75vh]">
        currentTab === ANALYTICS_PAGE_TABS[0].value && <AppAnalytis />
      </div>
    </PatternLayout>
  )
}

export default Page
