import type { BondFormFields } from '@/hooks/use-bond-form'
import { useFormContext } from 'react-hook-form'

export const useBondFormContext = () => {
  return useFormContext<BondFormFields>()
}
