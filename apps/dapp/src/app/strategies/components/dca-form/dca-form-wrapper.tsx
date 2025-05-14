'use client'
import DcaFormBanner from '@/app/strategies/components/dca-form-banner'
import DcaForm from '@/app/strategies/components/dca-form/dca-form'
import OrdersTracker from '@/app/strategies/components/orders-tracker/orders-tracker'
import Confetti from '@/components/confeti/confetti'
import TestnetBanner from '@/components/testbet-banner/testnet-banner'
import { useTokenNotifications } from '@/hooks/token-notifications/use-token-notifications'
import { useTwap } from '@/hooks/twap/use-twap'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import { DEFAULT_DCA_FROM_TOKEN, DEFAULT_TO_TOKEN } from '@/lib/constants'
import { useOBStore } from '@/store/store'
import { useEffect } from 'react'

const DcaFormWrapper = () => {
  useFetchTokenList({})
  useTokenNotifications()

  const {
    readyForTransfer,
    isTransferButtonLoading,
    balance,
    disableTwapButton,
    activateTwap,
    tradeHistory,
    twapAccount,
    hasSufficientBooga,
    refetchAutomations,
    isTradeHistoryFetching,
    handleConsoleWithdrawal,
    isWithdrawalLoading,
  } = useTwap()

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    setFromToken(DEFAULT_DCA_FROM_TOKEN)
    setToToken(DEFAULT_TO_TOKEN)
  }, [])

  return (
    <>
      <div className="px-5 md:px-0 flex flex-col lg:flex-row justify-center items-center">
        <div className="flex flex-col w-fit">
          <TestnetBanner />
          <DcaFormBanner
            twapAccount={twapAccount}
            hasEnoughBooga={hasSufficientBooga}
          />
          <div className="flex flex-col lg:flex-row gap-2 mt-2">
            <DcaForm
              readyForTransfer={readyForTransfer}
              isTransferButtonLoading={isTransferButtonLoading}
              balance={balance}
              disableTwapButton={disableTwapButton}
              activateTwap={activateTwap}
              hasEnoughBooga={hasSufficientBooga}
              handleConsoleWithdrawal={handleConsoleWithdrawal}
              twapAccount={twapAccount}
              isWithdrawalLoading={isWithdrawalLoading}
            />
            <OrdersTracker
              tradeHistory={tradeHistory as any}
              refetchTradeHistory={refetchAutomations}
              isTradeHistoryFetching={isTradeHistoryFetching}
            />
          </div>
        </div>
      </div>
      <Confetti />
    </>
  )
}

export default DcaFormWrapper
