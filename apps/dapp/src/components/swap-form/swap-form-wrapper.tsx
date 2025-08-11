'use client'

import Confetti from '@/components/confeti/confetti'
import TokenRoute from '@/components/token-route/token-route'
import { useTradeData } from '@/hooks/trade-data/use-trade-data'
import SwapForm from './swap-form'

const SwapFormWrapper = () => {
  const {
    data: tradeData,
    isLoading,
    isParamsChangedFetching,
    gasEstimation,
    isFetching,
  } = useTradeData()

  return (
    <div className="flex flex-1 justify-center items-center">
      <div className="flex flex-col lg:flex-row justify-center items-center">
        <div className="flex flex-col gap-1 px-2">
          <div className="flex flex-col lg:flex-row gap-3">
            <SwapForm
              obTradeData={tradeData}
              isTradeDataLoading={isParamsChangedFetching}
              gasEstimation={gasEstimation}
              isFetching={isFetching || isLoading}
            />
            <TokenRoute isLoading={isLoading} />
          </div>
        </div>
      </div>
      <Confetti />
    </div>
  )
}

export default SwapFormWrapper
