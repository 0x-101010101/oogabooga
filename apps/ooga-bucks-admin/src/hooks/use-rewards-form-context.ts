import { useFormContext } from 'react-hook-form'
import type { RewardsFormFields } from '@/hooks/use-rewards-form'

export const useRewardsFormContext = () => {
  return useFormContext<RewardsFormFields>()
}
