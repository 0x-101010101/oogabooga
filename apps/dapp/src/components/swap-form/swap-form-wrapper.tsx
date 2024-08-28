"use client";

import React from "react";
import TokenRoutes from "@/components/token-route/token-routes";
import Image from "next/image";
import { useTradeData } from "@/hooks/use-trade-data";
import SwapForm from "./swap-form";
import TradeAnalysisPopup from "@/components/trade-analysis-popup/trade-analysis-popup";
import Confetti from "@/components/confeti/confetti";

const SwapFormWrapper = () => {
  const {
    data: tradeData,
    isLoading,
    isParamsChangedFetching,
  } = useTradeData();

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
            />
            <TokenRoutes />
          </>
        )}
      </div>
      <TradeAnalysisPopup />
      <Confetti />
    </div>
  );
};

export default SwapFormWrapper;
