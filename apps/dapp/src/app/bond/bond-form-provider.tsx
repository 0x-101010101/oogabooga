'use client'

import type React from 'react'
import { FormProvider } from 'react-hook-form'
import { useBondForm } from '@/hooks/use-bond-form'

const BondFormProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const bondForm = useBondForm()

  return <FormProvider {...bondForm}>{children}</FormProvider>
}

export default BondFormProvider
