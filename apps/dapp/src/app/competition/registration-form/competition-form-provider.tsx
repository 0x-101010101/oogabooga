'use client'

import { useCompetitionForm } from '@/app/competition/registration-form/hooks/use-competition-form'
import type React from 'react'
import { FormProvider } from 'react-hook-form'

const CompetitionFormProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const competitionForm = useCompetitionForm()

  return <FormProvider {...competitionForm}>{children}</FormProvider>
}

export default CompetitionFormProvider
