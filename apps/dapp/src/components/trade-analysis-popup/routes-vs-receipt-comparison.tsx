import React, { useEffect, useState } from "react";
import ComparisonItem from "@/components/trade-analysis-popup/comparison-item";
import ComparisonTab from "@/components/trade-analysis-popup/comparassion-tab";
import { useLiqProviderVsReceiptPriceDiffs } from "@/hooks/use-liquidity-provider-vs-receipt-diff";
import { PriceDiff, SwapReceipt } from "@/lib/types";

type RoutesVsReceiptComparisonProps = {
  swapReceipt: SwapReceipt;
};

const RoutesVsReceiptComparison = ({
  swapReceipt,
}: RoutesVsReceiptComparisonProps) => {
  const { priceDiffs } = useLiqProviderVsReceiptPriceDiffs({ swapReceipt });

  const [curPriceDif, setCurPriceDif] = useState<null | PriceDiff>(null);

  useEffect(() => {
    setCurPriceDif(
      priceDiffs.sort((a, b) => b.usdPriceDiff - a.usdPriceDiff)[0]
    );
  }, [priceDiffs]);

  return (
    <>
      {curPriceDif && (
        <div className="flex flex-col gap-4 justify-center items-center">
          <ComparisonItem
            liquidityProvider={curPriceDif.source}
            priceDiff={curPriceDif.usdPriceDiff}
          />

          <div className="flex flex-row border border-[#404040] rounded-lg overflow-hidden w-fit">
            {priceDiffs.map((priceDiff) => (
              <ComparisonTab
                key={priceDiff.source}
                curPriceDiff={curPriceDif}
                priceDiff={priceDiff}
                onClick={setCurPriceDif}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default RoutesVsReceiptComparison;
