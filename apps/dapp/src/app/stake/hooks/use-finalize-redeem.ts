import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useAccount, useReadContract } from 'wagmi'

type useFinalizeRedeemParams = {
  onSuccess?: () => void
}

export const useFinalizeRedeem = ({ onSuccess }: useFinalizeRedeemParams) => {
  const { address } = useAccount()

  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onClaimSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    onSuccess?.()
    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const { data: oogaBalance, error: readOogaBalanceError } = useReadContract({
    address: CONFIG.OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address!],
  })

  const errors = useMemo(
    () => getErrorArray(readOogaBalanceError),
    [readOogaBalanceError],
  )
  useToastMessages({ type: 'apiError', errors })

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onClaimSuccess,
    successMessage: 'Claim success!',
  })

  const claim = (index: number) => {
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS as Address,
      abi: SOOGA_ABI,
      functionName: 'finalizeRedeem',
      args: [BigInt(index)],
    })
  }

  return { oogaBalance, claim, isPending, error }
}
