import type { DcaFormFields } from '@/app/strategies/hooks/use-dca-form'
import { useFormContext } from 'react-hook-form'

export const useDcaFormContext = () => {
  return useFormContext<DcaFormFields>()
}
