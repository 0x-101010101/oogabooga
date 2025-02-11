import { CONFIG } from '@/config/env'
import { VALIDATION_MESSAGES } from '@/lib/assets/validation-messages'
import { DEFAULT_SLIPPAGE } from '@/lib/constants'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'

export type SwapFormFields = {
  fromTokenAmount?: string
  fromTokenStyledAmount?: string
  toTokenAmount?: string
  toTokenStyledAmount?: string
  slippage: number
  isGaslessTx: boolean
  isAgreedWithHighPriceImpact?: boolean
}

export const SWAP_FORM_DEFAULT_VALUES: SwapFormFields = {
  fromTokenAmount: '1',
  fromTokenStyledAmount: '1',
  toTokenAmount: '',
  toTokenStyledAmount: '',
  slippage: DEFAULT_SLIPPAGE, //0.5% for user, 0.005 for api
  isGaslessTx: CONFIG.IS_GASLESS_TX_ENABLED,
  isAgreedWithHighPriceImpact: false,
}

const schema = z.object({
  fromTokenAmount: z.string(),
  toTokenAmount: z.string(),
  slippage: z.coerce
    .number()
    .gt(0, VALIDATION_MESSAGES.SLIPPAGE_MIN_MAX)
    .max(100, VALIDATION_MESSAGES.SLIPPAGE_MIN_MAX),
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
