import { useOBStore } from "@/store/store";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import Image from "next/image";
import SwapResultCaption from "@/components/trade-analysis-popup/swap-result-caption";
import React, { useRef } from "react";
import { usePageSize } from "@/hooks/use-page-size";
import RoutesVsReceiptComparison from "@/components/trade-analysis-popup/routes-vs-receipt-comparison";

const TradeAnalysisPopup = () => {
  const { isMobile } = usePageSize();

  const isTradeAnalysisModalVisible =
    useOBStore.use.isTradeAnalysisModalVisible();
  const setIsTradeAnalysisModalVisible =
    useOBStore.use.setIsTradeAnalysisModalVisible();
  const swapReceipt = useOBStore.use.tradeAnalysisSwapReceipt();

  const surplusDivRef = useRef(null);

  return (
    <Dialog
      open={isTradeAnalysisModalVisible}
      onOpenChange={setIsTradeAnalysisModalVisible}
    >
      <DialogContent className=" bg-mainblack border-none lg:min-w-[1058px]">
        <DialogHeader className="text-white text-left">
          <DialogTitle className="text-medium text-white text-[26px] ">
            <div className="flex flex-row gap-2 items-center">
              <Image src="/logo.svg" alt="Logo" width={31} height={37} />
              <p className="audiowide-regular text-[18px] leading-[18px]  text-primary text-left">
                OOGA
                <br />
                BOOGA
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className="w-full border-b"></div>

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
  );
};

export default TradeAnalysisPopup;
