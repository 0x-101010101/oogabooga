import React from "react";
import TokenAvatar from "@/components/token-avatar/token-avatar";
import { formatBigIntTokenAmount } from "@/lib/utils";
import { SwapReceipt } from "@/lib/types";

type SwapReceiptProps = {
  swapReceipt: SwapReceipt | undefined;
};

const SwapResultCaption = ({ swapReceipt }: SwapReceiptProps) => {
  if (!swapReceipt) return null;

  const { fromToken, fromTokenAmount, toToken, toTokenAmount } = swapReceipt;

  return (
    <div className="flex flex-col md:flex-row gap-1 text-white items-center mb-4">
      <div className="flex flex-row gap-2 items-center">
        <TokenAvatar
          tokenImageUrl={fromToken?.tokenURI}
          tokenName={fromToken?.name}
          size={20}
        />
        <p className="text-[22px]">
          {formatBigIntTokenAmount(
            fromTokenAmount,
            fromToken?.decimals,
            fromToken?.symbol
          )}
        </p>
      </div>
      <p className="text-[12px]">for</p>
      <div className="flex flex-row gap-2 items-center">
        <TokenAvatar
          tokenImageUrl={toToken?.tokenURI}
          tokenName={toToken?.name}
          size={20}
        />
        <p className="text-[22px]">
          {formatBigIntTokenAmount(
            toTokenAmount,
            toToken?.decimals,
            toToken?.symbol
          )}
        </p>
      </div>
    </div>
  );
};

export default SwapResultCaption;
