import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useMetaAggTradeData } from '@/app/meta-aggregator/hooks/use-meta-agg-trade-data'
import MobileNavButton from '@/components/mobile-nav-button/mobile-nav-button'
import SwapForm from '@/components/swap-form/swap-form'
import { DEFAULT_CHAIN_ID, IS_DEV_ENV } from '@/config/env'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { isBeraChain } from '@/lib/utils'
import { useOBStore } from '@/store/store'

interface MetaSwapFormWrapperProps {
  showSwapForm?: boolean
  onToggleView?: () => void
}

const MetaSwapFormWrapper = ({
  showSwapForm = true,
  onToggleView,
}: MetaSwapFormWrapperProps) => {
  const router = useRouter()

  const { data: tradeData, gasEstimation } = useMetaAggTradeData()

  useFetchTokenList({})

  useEffect(() => {
    if (isBeraChain(DEFAULT_CHAIN_ID) || !IS_DEV_ENV) {
      router.push('/')
    }
  }, [router])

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
