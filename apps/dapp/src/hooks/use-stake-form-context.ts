import { useFormContext } from "react-hook-form";
import { StakeFormFields } from "@/hooks/use-stake-form";

export const useStakeFormContext = () => {
  return useFormContext<StakeFormFields>();
};
