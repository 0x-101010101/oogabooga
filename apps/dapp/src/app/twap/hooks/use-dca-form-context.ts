import { useFormContext } from 'react-hook-form'
import type { DcaFormFields } from '@/app/twap/hooks/use-dca-form'

export const useDcaFormContext = () => {
  return useFormContext<DcaFormFields>()
}
