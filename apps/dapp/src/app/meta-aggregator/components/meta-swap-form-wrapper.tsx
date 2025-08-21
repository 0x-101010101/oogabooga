import { useMetaAggTradeData } from '@/app/meta-aggregator/hooks/use-meta-agg-trade-data'
import MobileNavButton from '@/components/mobile-nav-button/mobile-nav-button'
import SwapForm from '@/components/swap-form/swap-form'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useOBStore } from '@/store/store'

interface MetaSwapFormWrapperProps {
  showSwapForm?: boolean
  onToggleView?: () => void
}

const MetaSwapFormWrapper = ({
  showSwapForm = true,
  onToggleView,
}: MetaSwapFormWrapperProps) => {
  const { data: tradeData, gasEstimation } = useMetaAggTradeData()

  useFetchTokenList({})

  const isRefreshing = useOBStore.use.isRefreshing()
  const isUserOutOfTab = useOBStore.use.isUserOutOfTab()

  return (
    <SwapForm
      metaAggTradeData={tradeData}
      isTradeDataLoading={false}
      gasEstimation={gasEstimation}
      isFetching={gasEstimation.isFetching || isRefreshing || isUserOutOfTab}
      isMetaAggregator={true}
      mobileNavButton={
        onToggleView ? (
          <MobileNavButton
            showSwapForm={showSwapForm}
            onToggle={onToggleView}
          />
        ) : undefined
      }
    />
  )
}

export default MetaSwapFormWrapper
