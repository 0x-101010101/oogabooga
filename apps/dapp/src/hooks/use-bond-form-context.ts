import { useFormContext } from 'react-hook-form'
import type { BondFormFields } from '@/hooks/use-bond-form'

export const useBondFormContext = () => {
  return useFormContext<BondFormFields>()
}
