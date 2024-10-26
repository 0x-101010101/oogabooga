'use client'

import { useRewardsForm } from '@/hooks/use-rewards-form'
import type React from 'react'
import { FormProvider } from 'react-hook-form'

const RewardsFormProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const rewardsForm = useRewardsForm()

  return <FormProvider {...rewardsForm}>{children}</FormProvider>
}

export default RewardsFormProvider
