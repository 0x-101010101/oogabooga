'use client'

import { useEffect, useState } from 'react'
import AggregatorsRoute from '@/app/meta-aggregator/components/aggergators-route/aggregators-route'
import StreamFetcher from '@/app/meta-aggregator/components/aggergators-route/stream-fetcher'
import MetaSwapFormWrapper from '@/app/meta-aggregator/components/meta-swap-form-wrapper'
import Confetti from '@/components/confeti/confetti'
import PatternLayout from '@/components/layouts/pattern-layout'
import VisibilityWrapper from '@/components/visibility-wrapper/visibility-wrapper'
import { usePageSize } from '@/hooks/use-page-size'
import { useOBStore } from '@/store/store'

const MetaAggregatorWrapper = () => {
  const { isMobile } = usePageSize()
  const isUserOutOfTab = useOBStore.use.isUserOutOfTab()

  const [isSwapFormVisible, setIsSwapFormVisible] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!isMobile) {
      setIsSwapFormVisible(true)
    }
  }, [isMobile])

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  const toggleComponentView = () => {
    setIsSwapFormVisible(!isSwapFormVisible)
  }

  const shouldHideSwapForm =
    (isMobile && isUserOutOfTab) || (isMobile && !isSwapFormVisible)
  const shouldHideAggregatorsRoute =
    isUserOutOfTab && isMobile ? false : isMobile && isSwapFormVisible

  if (isLoading) {
    return (
      <PatternLayout>
        <div
          className="flex flex-1 justify-center items-center"
          style={{
            background: `url('/pattern.png') repeat black`,
          }}
        >
          <div className="flex justify-center items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
          </div>
        </div>
      </PatternLayout>
    )
  }

  return (
    <PatternLayout>
      <StreamFetcher />
      <div
        className="flex flex-1 justify-center items-center"
        style={{
          background: `url('/pattern.png') repeat black`,
        }}
      >
        <div className="flex flex-col lg:flex-row justify-center items-center relative w-full">
          <div className="flex flex-col gap-1 px-2">
            <div className="flex flex-col lg:flex-row gap-3">
              <VisibilityWrapper isHidden={shouldHideSwapForm}>
                <MetaSwapFormWrapper
                  showSwapForm={isSwapFormVisible}
                  onToggleView={isMobile ? toggleComponentView : undefined}
                />
              </VisibilityWrapper>
              <VisibilityWrapper
                className="w-full min-w-[300px] max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px]"
                isHidden={shouldHideAggregatorsRoute}
              >
                <AggregatorsRoute
                  showSwapForm={isSwapFormVisible}
                  onToggleView={isMobile ? toggleComponentView : undefined}
                />
              </VisibilityWrapper>
            </div>
          </div>
        </div>
        <Confetti />
      </div>
    </PatternLayout>
  )
}

export default MetaAggregatorWrapper
