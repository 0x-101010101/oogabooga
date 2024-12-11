import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

type UseOogaStakeParams = {
  onSuccess?: () => void
}

export const useOogaStake = ({ onSuccess }: UseOogaStakeParams) => {
  const queryClient = useQueryClient()
  const { showErrorToast } = useErrorToast()

  const { SOOGA_TOKEN_ADDRESS } = useObConfig()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onStakingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })

    onSuccess?.()
  }, [queryClient])

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onStakingSuccess,
    successMessage: 'Staking success!',
  })

  const stake = (amount: bigint) => {
    if (SOOGA_TOKEN_ADDRESS) {
      writeContract({
        address: SOOGA_TOKEN_ADDRESS,
        abi: SOOGA_ABI,
        functionName: 'convert',
        args: [amount ?? 0n],
      })
    } else {
      showErrorToast('Can not claim sOoga token on this chain')
    }
  }

  return { stake, isPending, error }
}
