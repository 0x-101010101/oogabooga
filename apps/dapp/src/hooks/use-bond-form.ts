import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'
import { BOND_FORM_STEPS, UN_BOND_FORM_STEPS } from '@/app/bond/constant'

export type BondFormFields = {
  tokenAmount: string
  bondedTokenAmount: string
  styledTokenAmount: string
  styledBondedTokenAmount: string
  formType: string
  bondFormStep: string
  bondFormSubStep: string
  redeemFormStep: string
  redeemFormSubStep: string
  duration: string
  durationInSeconds: number
  cooldownRatio: number
  maxDuration: number
  minDuration: number
}

export const BOND_FORM_DEFAULT_VALUES: BondFormFields = {
  tokenAmount: '',
  bondedTokenAmount: '',
  styledTokenAmount: '',
  styledBondedTokenAmount: '',
  formType: 'bond',
  bondFormStep: BOND_FORM_STEPS[0].name,
  bondFormSubStep: BOND_FORM_STEPS[0].subSteps![0]!,
  redeemFormStep: UN_BOND_FORM_STEPS[0].name,
  redeemFormSubStep: UN_BOND_FORM_STEPS[1].subSteps![0]!,
  duration: '7',
  cooldownRatio: 0,
  durationInSeconds: 600,
  maxDuration: 0,
  minDuration: 0,
}

const schema = z
  .object({
    tokenAmount: z.string(),
    bondedTokenAmount: z.string(),
    styledTokenAmount: z.string(),
    styledBondedTokenAmount: z.string(),
    formType: z.string(),
    bondFormStep: z.string(),
    redeemFormStep: z.string(),
    duration: z.string(),
    durationInSeconds: z.number(),
    cooldownRatio: z.number(),
    maxDuration: z.number(),
    minDuration: z.number(),
    bondFormSubStep: z.string(),
    redeemFormSubStep: z.string(),
  })
  .superRefine((data, ctx) => {
    const { redeemFormStep, formType, duration, maxDuration, minDuration } =
      data

    const durationAmount = Number(duration.replace(/\s+/g, ''))
    if (redeemFormStep === 'unbond' && formType === 'unbond') {
      if (durationAmount < minDuration || durationAmount > maxDuration) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duration must be between ${minDuration} and ${maxDuration}.`,
          path: ['duration'],
        })
      }
    }
  })

export const useBondForm = () => {
  return useForm<BondFormFields>({
    defaultValues: BOND_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
