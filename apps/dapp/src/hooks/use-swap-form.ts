import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'
import { isAddress } from 'viem'
import { CONFIG } from '@/config/env'

export type SwapFormFields = {
  fromTokenAmount?: string
  fromTokenStyledAmount?: string
  toTokenAmount?: string
  toTokenStyledAmount?: string
  isGaslessTx: boolean
  isAgreedWithHighPriceImpact?: boolean
  airdropAddress?: string
}

export const SWAP_FORM_DEFAULT_VALUES: SwapFormFields = {
  fromTokenAmount: '1',
  fromTokenStyledAmount: '1',
  toTokenAmount: '',
  toTokenStyledAmount: '',
  isGaslessTx: CONFIG.IS_GASLESS_TX_ENABLED,
  isAgreedWithHighPriceImpact: false,
  airdropAddress: '',
}

const schema = z.object({
  fromTokenAmount: z.string().optional(),
  fromTokenStyledAmount: z.string().optional(),
  toTokenStyledAmount: z.string().optional(),
  toTokenAmount: z.string().optional(),
  isGaslessTx: z.boolean(),
  isAgreedWithHighPriceImpact: z.boolean().optional(),
  airdropAddress: z
    .string()
    .optional()
    .refine((val) => val && isAddress(val), {
      message: 'Not an address',
    }),
})

export const useSwapForm = () => {
  return useForm<SwapFormFields>({
    defaultValues: SWAP_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
