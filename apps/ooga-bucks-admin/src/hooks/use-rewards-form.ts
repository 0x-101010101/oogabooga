import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'

export type RewardsFormFields = {
  apiKey: string
  code: string
  tweetLink: string
  header: string
  message: string
}

const REWARDS_FORM_DEFAULT_VALUES: RewardsFormFields = {
  apiKey: '',
  code: '',
  tweetLink: '',
  header: '',
  message: '',
}

const schema = z.object({
  apiKey: z.string(),
  code: z.string(),
  tweetLink: z.string(),
  header: z.string(),
  message: z.string(),
})

export const useRewardsForm = () => {
  return useForm<RewardsFormFields>({
    defaultValues: REWARDS_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
