import type { StakeFormFields } from '@/hooks/use-stake-form'
import { useFormContext } from 'react-hook-form'

export const useStakeFormContext = () => {
  return useFormContext<StakeFormFields>()
}
