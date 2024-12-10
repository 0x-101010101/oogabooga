import { validateCode } from '@/app/oogabucks/utils'
import { STAKE_FORM_STEPS, UN_STAKE_FORM_STEPS } from '@/app/stake/constant'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'

export type StakeFormFields = {
  tokenAmount: string
  stakedTokenAmount: string
  styledTokenAmount: string
  styledStakedTokenAmount: string
  formType: string
  stakeFormStep: string
  stakeFormSubStep: string
  redeemFormStep: string
  redeemFormSubStep: string
  duration: string
  durationInSeconds: number
  cooldownRatio: number
  maxDuration: number
  minDuration: number
  redeemOogaBucksAmount: string
  oogaBucksCode: string
}

export const STAKE_FORM_DEFAULT_VALUES: StakeFormFields = {
  tokenAmount: '',
  stakedTokenAmount: '',
  styledTokenAmount: '',
  styledStakedTokenAmount: '',
  formType: 'stake',
  stakeFormStep: STAKE_FORM_STEPS[0].name,
  stakeFormSubStep: STAKE_FORM_STEPS[0].subSteps?.[0]!,
  redeemFormStep: UN_STAKE_FORM_STEPS[0].name,
  redeemFormSubStep: UN_STAKE_FORM_STEPS[1].subSteps?.[0]!,
  duration: '7',
  cooldownRatio: 0,
  durationInSeconds: 600,
  maxDuration: 0,
  minDuration: 0,
  redeemOogaBucksAmount: '',
  oogaBucksCode: '',
}

const schema = z
  .object({
    tokenAmount: z.string(),
    stakedTokenAmount: z.string(),
    styledTokenAmount: z.string(),
    styledStakedTokenAmount: z.string(),
    formType: z.string(),
    stakeFormStep: z.string(),
    redeemFormStep: z.string(),
    duration: z.string(),
    durationInSeconds: z.number(),
    cooldownRatio: z.number(),
    maxDuration: z.number(),
    minDuration: z.number(),
    oogaBucksCode: z.string().refine(validateCode, {
      message: 'Invalid OogaBucks code format',
    }),
  })
  .superRefine((data, ctx) => {
    const { redeemFormStep, formType, duration, maxDuration, minDuration } =
      data

    const durationAmount = Number(duration.replace(/\s+/g, ''))
    if (redeemFormStep === 'unstake' && formType === 'unstake') {
      if (durationAmount < minDuration || durationAmount > maxDuration) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duration must be between ${minDuration} and ${maxDuration}.`,
          path: ['duration'],
        })
      }
    }
  })

export const useStakeForm = () => {
  return useForm<StakeFormFields>({
    defaultValues: STAKE_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
