'use client'
import GeneralStats from '@/app/analytics/general-stats/general-stats'
import TokenVolume from '@/app/analytics/token-volume/token-volume'
import Transactions from '@/app/analytics/transactions/transactions'
import Users from '@/app/analytics/users/users'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { usePageSize } from '@/hooks/use-page-size'

const Page = () => {
  const { isMobile } = usePageSize()
  useFetchTokenList()

  return (
    <div className="flex flex-col gap-4 py-12 max-w-[1280px] w-full px-4 lg:m-4 lg:px-0">
      <GeneralStats />
      {!isMobile && <TokenVolume />}
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <Transactions />
        <Users />
      </div>
    </div>
  )
}

export default Page
