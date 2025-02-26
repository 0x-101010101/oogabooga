import { CONFIG } from '@/config/env'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'

export type SwapFormFields = {
  fromTokenAmount?: string
  fromTokenStyledAmount?: string
  toTokenAmount?: string
  toTokenStyledAmount?: string
  isGaslessTx: boolean
  isAgreedWithHighPriceImpact?: boolean
}

export const SWAP_FORM_DEFAULT_VALUES: SwapFormFields = {
  fromTokenAmount: '1',
  fromTokenStyledAmount: '1',
  toTokenAmount: '',
  toTokenStyledAmount: '',
  isGaslessTx: CONFIG.IS_GASLESS_TX_ENABLED,
  isAgreedWithHighPriceImpact: false,
}

const schema = z.object({
  fromTokenAmount: z.string(),
  toTokenAmount: z.string(),
  isGaslessTx: z.boolean().default(true),
})

export const useSwapForm = () => {
  return useForm<SwapFormFields>({
    defaultValues: SWAP_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
