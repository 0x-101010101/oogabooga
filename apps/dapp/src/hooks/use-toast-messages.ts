import type { DefaultError } from '@tanstack/query-core'
import { useEffect } from 'react'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { DEFAULT_ERROR_MESSAGE } from '@/lib/constants/constants'
import { logger } from '@/lib/pino'
import type { ErrorType } from '@/lib/types'

type UseToastProps = {
  type: ErrorType
  errors?: DefaultError[] | null
}

export const useToastMessages = ({ type, errors }: UseToastProps) => {
  const { toast } = useToast()

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (type === 'apiError' && errors?.length) {
      errors.forEach((error) => {
        logger.error({ error })
        toast({
          variant: 'destructive',
          description: Toast({
            text: DEFAULT_ERROR_MESSAGE,
            type: 'apiError',
          }),
        })
      })
    }
  }, [type, errors])
}
