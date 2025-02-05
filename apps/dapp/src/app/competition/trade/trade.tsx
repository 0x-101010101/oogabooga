'use client'
import Confetti from '@/components/confeti/confetti'
import SwapForm from '@/components/swap-form/swap-form'
import TokenRoutes from '@/components/token-route/token-routes'
import { useFetchLiquidityProviders } from '@/hooks/use-fetch-liquidity-providers'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { useTradeData } from '@/hooks/use-trade-data'
import { DEFAULT_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants'
import { isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { ClientService } from '@oogabooga/token-list-api/types'
import Image from 'next/image'
import { useEffect } from 'react'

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

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!isEqualAddress(fromToken.address, DEFAULT_FROM_TOKEN.address)) {
      setFromToken(DEFAULT_FROM_TOKEN)
    }
    if (!isEqualAddress(toToken.address, DEFAULT_TO_TOKEN.address)) {
      setToToken(DEFAULT_TO_TOKEN)
    }
  }, [])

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
