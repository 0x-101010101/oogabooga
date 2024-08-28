import { useFormContext } from "react-hook-form";
import { SwapFormFields } from "@/hooks/use-swap-form";

export const useSwapFormContext = () => {
  return useFormContext<SwapFormFields>();
};
