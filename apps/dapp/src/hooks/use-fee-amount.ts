import { useOBStore } from "@/store/store";
import { formatUnits } from "viem";
import { useTokenUsdPrices } from "@/hooks/use-token-usd-prices";

type UseFeeAmountProps = {
  amountOutFee: bigint;
};

export const useFeeAmount = ({ amountOutFee }: UseFeeAmountProps) => {
  const toToken = useOBStore.use.toToken();

  const { prices: usdPrices } = useTokenUsdPrices([toToken]);

  const toTokenUsdPrice = usdPrices?.[0];
  const feeAmount = Number(formatUnits(amountOutFee, toToken.decimals));

  return {
    feeAmount: toTokenUsdPrice ? feeAmount * toTokenUsdPrice : 0,
  };
};
