import type { CompetitionFormFields } from '@/app/competition/registration-form/hooks/use-competition-form'
import { useFormContext } from 'react-hook-form'

export const useCompetitionFormContext = () => {
  return useFormContext<CompetitionFormFields>()
}
