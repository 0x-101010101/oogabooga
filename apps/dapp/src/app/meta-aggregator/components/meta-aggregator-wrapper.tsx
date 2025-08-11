'use client'

import { useState } from 'react'
import AggregatorsRoute from '@/app/meta-aggregator/components/aggergators-route/aggregators-route'
import StreamFetcher from '@/app/meta-aggregator/components/aggergators-route/stream-fetcher'
import MetaSwapFormWrapper from '@/app/meta-aggregator/components/meta-swap-form-wrapper'
import Confetti from '@/components/confeti/confetti'
import PatternLayout from '@/components/layouts/pattern-layout'
import { usePageSize } from '@/hooks/use-page-size'

const MetaAggregatorWrapper = () => {
  const { isMobile } = usePageSize()
  const [showSwapForm, setShowSwapForm] = useState(true)

  const toggleView = () => {
    setShowSwapForm(!showSwapForm)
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
              {(!isMobile || showSwapForm) && (
                <MetaSwapFormWrapper
                  showSwapForm={showSwapForm}
                  onToggleView={isMobile ? toggleView : undefined}
                />
              )}
              {(!isMobile || !showSwapForm) && (
                <AggregatorsRoute
                  showSwapForm={showSwapForm}
                  onToggleView={isMobile ? toggleView : undefined}
                />
              )}
            </div>
          </div>
        </div>
        <Confetti />
      </div>
    </PatternLayout>
  )
}

export default MetaAggregatorWrapper
