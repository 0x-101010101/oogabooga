import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { useOBStore } from "@/store/store";
import { formatWithSpaces } from "@/lib/utils";

export type useReverseSwapDirectionResult = {
  reverseSwapDirection: () => void;
};

export const useReverseSwapDirection = (): useReverseSwapDirectionResult => {
  const swapForm = useSwapFormContext();

  const fromToken = useOBStore.use.fromToken();
  const toToken = useOBStore.use.toToken();
  const setFromToken = useOBStore.use.setFromToken();
  const setToToken = useOBStore.use.setToToken();

  const toTokenAmount = swapForm.watch("toTokenAmount");
  const reverseSwapDirection = () => {
    const buffer = fromToken;
    setFromToken(toToken);
    setToToken(buffer);
    swapForm.setValue("fromTokenAmount", toTokenAmount);
    swapForm.setValue("fromTokenStyledAmount", formatWithSpaces(toTokenAmount));
  };

  return { reverseSwapDirection };
};
