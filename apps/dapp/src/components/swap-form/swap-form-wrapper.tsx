'use client'

import Confetti from '@/components/confeti/confetti'
import TokenRoutes from '@/components/token-route/token-routes'
import TradeAnalysisPopup from '@/components/trade-analysis-popup/trade-analysis-popup'
import { useFetchLiquidityProviders } from '@/hooks/use-fetch-liquidity-providers'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useTradeData } from '@/hooks/use-trade-data'
import Image from 'next/image'
import SwapForm from './swap-form'

const SwapFormWrapper = () => {
  const {
    data: tradeData,
    isLoading,
    isParamsChangedFetching,
    gasEstimation,
  } = useTradeData()

  useFetchLiquidityProviders()
  useFetchTokenList()

  return (
    <div
      className="flex flex-1 justify-center items-center"
      style={{ background: `url('/pattern.png') repeat black` }}
    >
      <div className="px-5 md:px-0 flex flex-col lg:flex-row justify-center items-center">
        {isLoading ? (
          <Image
            src="/loader.gif"
            alt="...Loading"
            height={64}
            width={64}
            unoptimized
          />
        ) : (
          <>
            <SwapForm
              tradeData={tradeData}
              isTradeDataLoading={isParamsChangedFetching}
              gasEstimation={gasEstimation}
            />
            <TokenRoutes />
          </>
        )}
      </div>
      <TradeAnalysisPopup />
      <Confetti />
    </div>
  )
}

export default SwapFormWrapper
