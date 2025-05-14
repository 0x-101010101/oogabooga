import { getTwapUserAccuoutDeploymentMetaData } from '@/api/ob-api/ob-api'
import { useObConfig } from '@/hooks/use-ob-config'
import type { BrahmaDeploymentParams } from '@oogabooga/twap-api/types'
import { useMutation } from '@tanstack/react-query'

export const usePostDeploymentTaskId = (
  onSuccessCallback: (taskId: string) => void,
  enabled = true,
) => {
  const { chainId, address } = useObConfig()

  const { mutate, mutateAsync, data, error, isPending } = useMutation({
    mutationKey: ['TwapUserAccountDeploymentTask', chainId, address],
    mutationFn: async (params: BrahmaDeploymentParams) => {
      if (!chainId || !address || !params) {
        throw new Error(
          'Missing required parameters: chainId, address, or params',
        )
      }
      return await getTwapUserAccuoutDeploymentMetaData(params, chainId)
    },
    retry: 2,
    retryDelay: 1000,
    onMutate: (params: BrahmaDeploymentParams) => {
      if (!enabled || !chainId || !address) {
        throw new Error('Mutation disabled or missing required parameters')
      }
      return { params }
    },
    onSuccess: (result) => {
      if (result.taskId) {
        onSuccessCallback(result.taskId)
      }
    },
  })

  return { mutate, mutateAsync, data, error, isPending }
}
