import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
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
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS as Address,
      abi: SOOGA_ABI,
      functionName: 'redeem',
      args: [amount, BigInt(duration)],
    })
  }

  return { unStake, isPending, error }
}
