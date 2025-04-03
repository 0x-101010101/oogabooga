import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

type UseOogaBondParams = {
  onSuccess?: () => void
}

export const useOogaBond = ({ onSuccess }: UseOogaBondParams) => {
  const queryClient = useQueryClient()
  const { showErrorToast } = useErrorToast()

  const { BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onBondingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })

    onSuccess?.()
  }, [queryClient])

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onBondingSuccess,
    successMessage: 'Bonding success!',
  })

  const bond = (amount: bigint) => {
    if (BONDED_OOGA_TOKEN_DETAILS.address) {
      writeContract({
        address: BONDED_OOGA_TOKEN_DETAILS.address,
        abi: BOOGA_ABI,
        functionName: 'convert',
        args: [amount ?? 0n],
      })
    } else {
      showErrorToast('Can not claim bOoga token on this chain')
    }
  }

  return { bond, isPending, error }
}
