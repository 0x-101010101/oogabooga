'use client'
import Image from 'next/image'
import { useRef } from 'react'
import { Logo } from '@/components/imgs/logo'
import RoutesVsReceiptComparison from '@/components/trade-analysis-popup/routes-vs-receipt-comparison'
import SwapResultCaption from '@/components/trade-analysis-popup/swap-result-caption'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { usePageSize } from '@/hooks/use-page-size'
import { isBeraChain } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'

const TradeAnalysisPopup = () => {
  const { isMobile } = usePageSize()

  const isTradeAnalysisModalVisible =
    useOBStore.use.isTradeAnalysisModalVisible()
  const setIsTradeAnalysisModalVisible =
    useOBStore.use.setIsTradeAnalysisModalVisible()
  const swapReceipt = useOBStore.use.tradeAnalysisSwapReceipt()

  const surplusDivRef = useRef(null)

  return (
    <Dialog
      open={isTradeAnalysisModalVisible}
      onOpenChange={setIsTradeAnalysisModalVisible}
    >
      <DialogContent
        className=" bg-mainblack border-none"
        style={{
          minWidth: isBeraChain(DEFAULT_CHAIN_ID) ? 1058 : 840,
        }}
      >
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            <div className="flex flex-row gap-2 items-center">
              <Logo width={31} height={37} />
              <p className="audiowide-regular text-[18px] leading-[18px]  text-primary text-left">
                OOGA
                <br />
                BOOGA
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b" />

        <div className="w-full flex flex-row gap-4">
          <div
            ref={surplusDivRef}
            className="py-6 justify-center text-white flex flex-col gap-2.5 w-full min-h-[463px] bg-[#262626] border border-[#404040] rounded-[10px] "
          >
            {swapReceipt ? (
              <div className="w-full flex flex-row gap-6 justify-center">
                <div>
                  <SwapResultCaption swapReceipt={swapReceipt} />

                  {isMobile && (
                    <RoutesVsReceiptComparison swapReceipt={swapReceipt} />
                  )}

                  {swapReceipt?.screenshot && !isMobile && (
                    <Image
                      src={swapReceipt.screenshot}
                      alt="Success"
                      height={350}
                      width={690}
                    />
                  )}
                </div>
                {!isMobile && (
                  <RoutesVsReceiptComparison swapReceipt={swapReceipt} />
                )}
              </div>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default TradeAnalysisPopup
