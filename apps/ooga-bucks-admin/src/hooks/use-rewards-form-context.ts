import type { RewardsFormFields } from '@/hooks/use-rewards-form'
import { useFormContext } from 'react-hook-form'

export const useRewardsFormContext = () => {
  return useFormContext<RewardsFormFields>()
}
