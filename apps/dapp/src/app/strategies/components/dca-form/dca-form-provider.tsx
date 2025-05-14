'use client'
import { useDcaForm } from '@/app/strategies/hooks/use-dca-form'
import { FormProvider } from 'react-hook-form'

export function DcaFormProvider({ children }: { children: React.ReactNode }) {
  const dcaForm = useDcaForm()

  return <FormProvider {...dcaForm}>{children}</FormProvider>
}
