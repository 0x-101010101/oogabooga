'use client'
import { useEffect } from 'react'
import DcaForm from '@/app/twap/components/dca-form/dca-form'
import OrdersTracker from '@/app/twap/components/orders-tracker/orders-tracker'
import Confetti from '@/components/confeti/confetti'
import ObCard from '@/components/ob-card/ob-card'
import { useTokenNotifications } from '@/hooks/token-notifications/use-token-notifications'
import { useTwap } from '@/hooks/twap/use-twap'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import {
  DEFAULT_DCA_FROM_TOKEN,
  DEFAULT_TO_TOKEN,
} from '@/lib/constants/constants'
import { useOBStore } from '@/store/store'

const DcaFormWrapper = () => {
  useFetchTokenList()
  useTokenNotifications()

  const {
    readyForTransfer,
    isTransferButtonLoading,
    balance,
    disableTwapButton,
    activateTwap,
    tradeHistory,
    twapAccount,
    refetchAutomations,
    isTradeHistoryFetching,
    handleConsoleWithdrawal,
    isWithdrawalLoading,
  } = useTwap()

  const setFromToken = useOBStore.use.setFromToken()
  const setToToken = useOBStore.use.setToToken()

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    setFromToken(DEFAULT_DCA_FROM_TOKEN)
    setToToken(DEFAULT_TO_TOKEN)
  }, [])

  return (
    <>
      <div className="px-5 md:px-0 flex flex-col lg:flex-row justify-center items-center">
        <div className="flex flex-col w-fit">
          <ObCard
            containerClasses="mb-4! max-w-[410px] lg:min-w-[1008px] lg:max-w-[1008px] xl:min-w-[1128px] xl:max-w-[1128px] bg-[#1A1A1A]!"
            contentClasses="border-none py-4"
            content={
              <div className="w-full flex flex-col justify-between items-start">
                <div className="w-full">
                  <p className="text-[26px] font-medium">
                    TWAPs are being sunset
                  </p>
                  <p className="text-[13px] text-[#787878]">
                    TWAPs which are powered by Brahma are being sunset, because
                    Brahma have disabled Berachain support.
                  </p>
                </div>
              </div>
            }
          />

          <div className="flex flex-col lg:flex-row gap-2 mt-2">
            <DcaForm
              readyForTransfer={readyForTransfer}
              isTransferButtonLoading={isTransferButtonLoading}
              balance={balance}
              disableTwapButton={disableTwapButton}
              activateTwap={activateTwap}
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
