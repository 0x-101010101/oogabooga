import type { SwapFormFields } from '@/hooks/use-swap-form'
import { useFormContext } from 'react-hook-form'

export const useSwapFormContext = () => {
  return useFormContext<SwapFormFields>()
}
