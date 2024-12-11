import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import * as Sentry from '@sentry/nextjs'

export const useErrorToast = () => {
  const { toast } = useToast()

  const showErrorToast = (errorMessage: string) => {
    toast({
      variant: 'destructive',
      description: Toast({
        text: errorMessage,
        type: 'error',
      }),
    })
    Sentry.captureMessage(errorMessage)
  }

  return {
    showErrorToast,
  }
}
