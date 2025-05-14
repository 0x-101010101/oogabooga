import { getTwapWithdrawalMetadata } from '@/api/ob-api/ob-api'
import type { UserTwapConsoleWithdraw } from '@/app/strategies/lib/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useMutation } from '@tanstack/react-query'

export const useWithdrawTwapFunds = () => {
  const { chainId, address } = useObConfig()

  const { mutate, mutateAsync, data, error } = useMutation({
    mutationKey: ['TwapFundsWithdrawal', chainId, address],
    mutationFn: async (params: UserTwapConsoleWithdraw) => {
      if (
        !chainId ||
        !address ||
        !params.eoa ||
        !params.chainId ||
        !params.consoleAddress ||
        !params.token ||
        !params.amount.toString()
      ) {
        return undefined
      }

      const calcellationParams = {
        chainId: params.chainId,
        eoa: params.eoa,
        consoleAddress: params.consoleAddress,
        token: params.token,
        amount: params.amount.toString(),
      }
      return await getTwapWithdrawalMetadata(calcellationParams, chainId)
    },
  })

  return { mutate, mutateAsync, data, error }
}
