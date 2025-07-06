import type { Hash } from 'viem'
import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'

export const useInfiniteLoadingToast = () => {
  const { toast } = useToast()

  const showInfiniteLoadingToast = (hash?: Hash) => {
    toast({
      description: Toast({
        headerMessage: 'Transaction pending',
        text: 'Please check the explorer for your transaction status.',
        hash,
        type: 'notification',
      }),
    })
  }

  return {
    showInfiniteLoadingToast,
  }
}
