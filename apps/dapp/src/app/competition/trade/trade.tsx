'use client'
import Confetti from '@/components/confeti/confetti'
import SwapForm from '@/components/swap-form/swap-form'
import TokenRoutes from '@/components/token-route/token-routes'
import { useFetchLiquidityProviders } from '@/hooks/use-fetch-liquidity-providers'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useTradeData } from '@/hooks/use-trade-data'
import { ClientService } from '@oogabooga/token-list-api/types'
import Image from 'next/image'

const Trade = () => {
  const {
    data: tradeData,
    isLoading,
    isParamsChangedFetching,
    gasEstimation,
    isFetching,
  } = useTradeData({ isTradingCompetition: true })

  useFetchLiquidityProviders()
  useFetchTokenList({ client: ClientService.TRADE_A_THON })

  return (
    <>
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
              isTradingCompetition={true}
              isFetching={isFetching}
            />
            <TokenRoutes />
          </>
        )}
      </div>
      <Confetti />
    </>
  )
}

export default Trade
