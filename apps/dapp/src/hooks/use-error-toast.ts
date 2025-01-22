import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import * as Sentry from '@sentry/nextjs'
import type { Hash } from 'viem'

export const useErrorToast = () => {
  const { toast } = useToast()

  const showErrorToast = (
    errorMessage: string,
    type?: 'error' | 'warning',
    hash?: Hash,
    headerMessage?: string,
  ) => {
    toast({
      variant: 'destructive',
      description: Toast({
        headerMessage: headerMessage,
        text: errorMessage,
        hash,
        type: type ?? 'error',
      }),
    })
    Sentry.captureMessage(errorMessage)
  }

  return {
    showErrorToast,
  }
}
