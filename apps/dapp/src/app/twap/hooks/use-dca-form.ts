import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'
import { type FrequencyType, TwapFrequency } from '@/app/twap/lib/types'
import { DEFAULT_SLIPPAGE } from '@/lib/constants/constants'

export type DcaFormFields = {
  fromTokenAmount: string
  styledFromTokenAmount: string
  frequency: string
  frequencyType: FrequencyType
  quantity: string
  slippage: string
  styledQuantity: string
}

export const DCA_FORM_DEFAULT_VALUES: DcaFormFields = {
  fromTokenAmount: '1',
  styledFromTokenAmount: '1',
  frequency: '1',
  frequencyType: 'minute',
  quantity: '1',
  styledQuantity: '1',
  slippage: DEFAULT_SLIPPAGE,
}

const schema = z.object({
  fromTokenAmount: z.string(),
  styledFromTokenAmount: z.string(),
  frequency: z.string(),
  frequencyType: z.enum(TwapFrequency),
  quantity: z.string(),
  slippage: z.string(),
  styledQuantity: z.string(),
})

export const useDcaForm = () => {
  return useForm<DcaFormFields>({
    defaultValues: DCA_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
