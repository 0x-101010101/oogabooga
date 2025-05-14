import { postTwapUserCancellationData } from '@/api/ob-api/ob-api'
import type { UserWithdrawSchema } from '@/app/strategies/lib/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useMutation } from '@tanstack/react-query'

export const useFetchCancelTwapData = () => {
  const { chainId, address } = useObConfig()

  const { mutate, mutateAsync, data, error } = useMutation({
    mutationKey: ['TwapCancellationMetadata', chainId, address],
    mutationFn: async (params: UserWithdrawSchema) => {
      if (
        !chainId ||
        !address ||
        !params.allocatedToken ||
        !params.chainId ||
        !params.consoleAddress ||
        !params.eoa ||
        !params.existingConsoleAddress ||
        !params.subAccountAddress ||
        !params.targetToken
      )
        return undefined

      const calcellationParams = {
        chainId: params.chainId,
        existingConsoleAddress: params.existingConsoleAddress,
        eoa: params.eoa,
        subAccountAddress: params.subAccountAddress,
        consoleAddress: params.subAccountAddress,
        targetToken: params.targetToken,
        allocatedToken: params.allocatedToken,
      }
      return await postTwapUserCancellationData(calcellationParams, chainId)
    },
  })

  return { mutate, mutateAsync, data, error }
}
