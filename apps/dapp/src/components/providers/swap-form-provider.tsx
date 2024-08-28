"use client";

import { useSwapForm } from "@/hooks/use-swap-form";
import { FormProvider } from "react-hook-form";

export function SwapFormProvider({ children }: { children: React.ReactNode }) {
  const swapForm = useSwapForm();

  return <FormProvider {...swapForm}>{children}</FormProvider>;
}
