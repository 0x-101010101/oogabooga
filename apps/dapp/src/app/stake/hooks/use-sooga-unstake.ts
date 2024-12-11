import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { Address } from 'viem'

type UseRedeemParams = {
  onSuccess?: () => void
}

export const useSoogaUnstake = ({ onSuccess }: UseRedeemParams) => {
  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()
  const { showErrorToast } = useErrorToast()

  const { SOOGA_TOKEN_ADDRESS } = useObConfig()

  const queryClient = useQueryClient()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onUnstakingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })

    onSuccess?.()
    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: 'Cooldown process initiated!',
    onSuccess: onUnstakingSuccess,
  })

  const unStake = (amount: bigint, duration: number) => {
    if (SOOGA_TOKEN_ADDRESS) {
      writeContract({
        address: SOOGA_TOKEN_ADDRESS as Address,
        abi: SOOGA_ABI,
        functionName: 'redeem',
        args: [amount, BigInt(duration)],
      })
    } else {
      showErrorToast('Can not claim sOoga token on this chain')
    }
  }

  return { unStake, isPending, error }
}
