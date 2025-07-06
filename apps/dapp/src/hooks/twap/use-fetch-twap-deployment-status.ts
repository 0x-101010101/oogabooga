import { useQuery } from '@tanstack/react-query'
import type { TaskStatusData } from 'brahma-console-kit'
import { useEffect, useState } from 'react'
import type { Hex } from 'viem'
import { getTwapDeployementStatus } from '@/api/ob-api/ob-api'
import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { useObConfig } from '../use-ob-config'

export const usePollDeploymentStatus = (
  taskId: string | undefined,
  onSuccessCallback: () => void,
  onErrorCallback: () => void,
  pollingInterval = 2000,
) => {
  const { chainId } = useObConfig()
  const [status, setStatus] = useState<TaskStatusData | null>(null)
  const [error, setError] = useState<Error | null>(null)

  const { data, error: queryError } = useQuery({
    queryKey: ['TwapDeploymentStatus', chainId, taskId],
    queryFn: async () => {
      if (!chainId || !taskId) {
        throw new Error('Missing chainId or taskId')
      }
      return await getTwapDeployementStatus(chainId, taskId)
    },
    enabled: !!(chainId && taskId),
    refetchInterval:
      status?.status === 'pending' || status?.status === 'executing'
        ? pollingInterval
        : false,
    retry: 3,
    retryDelay: 1000,
  })

  useEffect(() => {
    if (data) {
      setStatus(data)
      if (['successful'].includes(data.status)) {
        setError(null)
        onSuccessCallback()
      } else if (['failed', 'cancelled'].includes(data.status)) {
        setError(null)
        onErrorCallback()
      }
    }
    if (queryError) {
      setError(
        queryError instanceof Error
          ? queryError
          : new Error('Failed to poll deployment status'),
      )
      onErrorCallback()
    }
  }, [data, queryError, onSuccessCallback, onErrorCallback])

  useTransactionToast({
    isPending: status?.status === 'executing' || status?.status === 'pending',
    error,
    hash: status?.outputTransactionHash as Hex,
    isConfirmed: status?.status === 'successful',
    successMessage: 'Transaction confirmed',
  })

  return { deploymentStatus: status?.status, deploymentError: error }
}
