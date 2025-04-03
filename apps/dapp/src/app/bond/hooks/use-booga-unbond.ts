import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { Address } from 'viem'

type UseRedeemParams = {
  onSuccess?: () => void
}

export const useBoogaUnbond = ({ onSuccess }: UseRedeemParams) => {
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()
  const { showErrorToast } = useErrorToast()

  const { BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  const queryClient = useQueryClient()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onUnbondingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })

    onSuccess?.()
    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: 'Cooldown process initiated!',
    onSuccess: onUnbondingSuccess,
  })

  const unBond = (amount: bigint, duration: number) => {
    if (BONDED_OOGA_TOKEN_DETAILS.address) {
      writeContract({
        address: BONDED_OOGA_TOKEN_DETAILS.address as Address,
        abi: BOOGA_ABI,
        functionName: 'redeem',
        args: [amount, BigInt(duration)],
      })
    } else {
      showErrorToast('Can not claim bOoga token on this chain')
    }
  }

  return { unBond, isPending, error }
}
