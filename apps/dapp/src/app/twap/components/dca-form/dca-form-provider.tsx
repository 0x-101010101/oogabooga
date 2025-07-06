'use client'
import { FormProvider } from 'react-hook-form'
import { useDcaForm } from '@/app/twap/hooks/use-dca-form'

export function DcaFormProvider({ children }: { children: React.ReactNode }) {
  const dcaForm = useDcaForm()

  return <FormProvider {...dcaForm}>{children}</FormProvider>
}
