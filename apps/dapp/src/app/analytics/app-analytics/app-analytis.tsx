import GeneralStats from '@/app/analytics/app-analytics/general-stats/general-stats'
import TokenVolume from '@/app/analytics/app-analytics/token-volume/token-volume'
import Transactions from '@/app/analytics/app-analytics/transactions/transactions'
import Users from '@/app/analytics/app-analytics/users/users'
import { usePageSize } from '@/hooks/use-page-size'

const AppAnalytis = () => {
  const { isMobile } = usePageSize()

  return (
    <>
      <GeneralStats />
      {!isMobile && <TokenVolume />}
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <Transactions />
        <Users />
      </div>
    </>
  )
}

export default AppAnalytis
