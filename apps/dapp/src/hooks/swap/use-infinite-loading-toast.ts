import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import type { Hash } from 'viem'

export const useInfiniteLoadingToast = () => {
  const { toast } = useToast()

  const showInfiniteLoadingToast = (hash?: Hash) => {
    toast({
      description: Toast({
        headerMessage: 'Transaction status untraceable',
        text: 'Please check the explorer for transaction status',
        hash,
        type: 'notification',
      }),
    })
  }

  return {
    showInfiniteLoadingToast,
  }
}
