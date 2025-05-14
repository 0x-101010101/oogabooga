import { indexTwapTransaction } from '@/api/ob-api/ob-api'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { Hex } from 'viem'
import { useObConfig } from '../use-ob-config'

export const useIndexTwapTransaction = (
  txHash: Hex | null,
  enabled = true,
  onFinish?: () => void,
) => {
  const { chainId } = useObConfig()

  const mutation = useMutation({
    mutationKey: ['indexTwapTransaction', chainId, txHash],
    mutationFn: async () => {
      if (!txHash || !chainId) {
        throw new Error('Missing txHash or chainId')
      }

      return await indexTwapTransaction(txHash, chainId)
    },
    retry: 2,
    retryDelay: 1000,
    onSuccess: onFinish,
    onError: onFinish,
  })

  useEffect(() => {
    if (enabled && txHash && chainId && !mutation.isPending) {
      const timeoutId = setTimeout(() => {
        mutation.mutate()
      }, 500)

      return () => clearTimeout(timeoutId)
    }
  }, [txHash, chainId, enabled, mutation])

  return mutation
}
