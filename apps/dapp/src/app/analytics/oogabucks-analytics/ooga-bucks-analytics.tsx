import ClaimTxs from '@/app/analytics/oogabucks-analytics/components/claim-txs'
import ClaimVolume from '@/app/analytics/oogabucks-analytics/components/claim-value/claim-volume'
import ConvertVolume from '@/app/analytics/oogabucks-analytics/components/convert-value/convert-volume'
import GeneralStats from '@/app/analytics/oogabucks-analytics/components/general-stats'
import Holders from '@/app/analytics/oogabucks-analytics/components/holders'
import { usePageSize } from '@/hooks/use-page-size'
import ConvertTxn from './components/convert-txn'

const OogaBucksAnalytics = () => {
  const { isMobile } = usePageSize()

  return (
    <>
      <GeneralStats />
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <ClaimVolume />
        </div>
        <div className="flex-1">
          <ConvertVolume />
        </div>
      </div>
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <Holders />
        </div>
        <div className="flex-1">
          <ClaimTxs />
        </div>
      </div>
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <ConvertTxn />
        </div>
        <div className="flex-1" />
      </div>
    </>
  )
}

export default OogaBucksAnalytics
