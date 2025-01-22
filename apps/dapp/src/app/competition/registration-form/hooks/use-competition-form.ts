import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@oogabooga/core/zod'
import { useForm } from 'react-hook-form'

export type CompetitionFormFields = {
  tweeterLink: string
}

const COMPETITION_FORM_DEFAULT_VALUES: CompetitionFormFields = {
  tweeterLink: '',
}

const schema = z.object({
  tweeterLink: z
    .string()
    .url()
    .refine((url) => url.includes('x.com'), {
      message: 'Must be a valid Twitter URL',
    }),
})

export const useCompetitionForm = () => {
  return useForm<CompetitionFormFields>({
    defaultValues: COMPETITION_FORM_DEFAULT_VALUES,
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
  })
}
