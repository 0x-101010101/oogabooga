'use client'

import { FormProvider } from 'react-hook-form'
import { useSwapForm } from '@/hooks/use-swap-form'

export function SwapFormProvider({ children }: { children: React.ReactNode }) {
  const swapForm = useSwapForm()

  return <FormProvider {...swapForm}>{children}</FormProvider>
}
