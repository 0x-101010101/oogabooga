import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import type { Hash } from 'viem'

export const useInfiniteLoadingToast = () => {
  const { toast } = useToast()

  const showInfiniteLoadingToast = (hash?: Hash) => {
    toast({
      description: Toast({
        headerMessage: 'Transaction status untraceable',
        text: 'The Berachain RPC is experiencing high amounts of volume, and transactions may not be able to tracked in time. Please check the explorer for your transaction status.',
        hash,
        type: 'notification',
      }),
    })
  }

  return {
    showInfiniteLoadingToast,
  }
}
