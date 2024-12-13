import ClaimTxs from '@/app/analytics/oogabucks-analytics/components/claim-txs'
import ClaimVolumeChart from '@/app/analytics/oogabucks-analytics/components/claim-volume-chart'
import ConvertVolumeChart from '@/app/analytics/oogabucks-analytics/components/convert-volume-chart'
import GeneralStats from '@/app/analytics/oogabucks-analytics/components/general-stats'
import Holders from '@/app/analytics/oogabucks-analytics/components/holders'
import HoldersChart from '@/app/analytics/oogabucks-analytics/components/holders-chart'
import TimeFrameCard from '@/components/time-frame-card/time-frame-card'
import { usePageSize } from '@/hooks/use-page-size'
import ConvertTxn from './components/convert-txn'

const OogaBucksAnalytics = () => {
  const { isMobile } = usePageSize()

  return (
    <>
      <GeneralStats />
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <TimeFrameCard
            header="Claimed Volume"
            content={(timeframe) => <ClaimVolumeChart timeframe={timeframe} />}
          />
        </div>
        <div className="flex-1">
          <TimeFrameCard
            header="Converted Volume"
            content={(timeframe) => (
              <ConvertVolumeChart timeframe={timeframe} />
            )}
          />
        </div>
      </div>
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <Holders />
        </div>
        <div className="flex-1">
          <TimeFrameCard
            header="Holders"
            content={(timeframe) => <HoldersChart timeframe={timeframe} />}
          />
        </div>
      </div>
      <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-4`}>
        <div className="flex-1">
          <ConvertTxn />
        </div>
        <div className="flex-1">
          <ClaimTxs />
        </div>
      </div>
    </>
  )
}

export default OogaBucksAnalytics
