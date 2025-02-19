'use client'

import Confetti from '@/components/confeti/confetti'
import TestnetBanner from '@/components/testbet-banner/testnet-banner'
import TokenRoutes from '@/components/token-route/token-routes'
import { useTokenNotifications } from '@/hooks/token-notifications/use-token-notifications'
import useEstimateGasFees from '@/hooks/use-estimate-gas-prices'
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
    isFetching,
  } = useTradeData()

  useFetchLiquidityProviders()
  useFetchTokenList({})
  useEstimateGasFees()
  useTokenNotifications()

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
          <div className="flex flex-col gap-1">
            <TestnetBanner />
            <div className="flex flex-col lg:flex-row gap-3">
              <SwapForm
                tradeData={tradeData}
                isTradeDataLoading={isParamsChangedFetching}
                gasEstimation={gasEstimation}
                isFetching={isFetching}
              />
              <TokenRoutes />
            </div>
          </div>
        )}
      </div>
      <Confetti />
    </div>
  )
}

export default SwapFormWrapper
