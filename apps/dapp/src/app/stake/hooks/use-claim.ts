import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import { getErrorArray, isBerachain } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { erc20Abi } from 'viem'
import { useAccount, useChainId, useReadContract } from 'wagmi'

export const useClaim = () => {
  const { address } = useAccount()
  const chainId = useChainId()
  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const {
    data: oogaBalance,
    refetch: refetchOogaBalance,
    error: readOogaBalanceError,
  } = useReadContract({
    address: CONFIG.OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address!],
    query: {
      enabled: !!address && isBerachain(chainId),
    },
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const onClaimSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    refetchOogaBalance()

    setConfettiVisible(true)
    playOogaBooga()
  }, [queryClient])

  const errors = useMemo(
    () => getErrorArray(readOogaBalanceError),
    [readOogaBalanceError],
  )
  useToastMessages({ type: 'apiError', errors })

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onClaimSuccess,
    successMessage: 'Claim success!',
  })

  const claim = () => {
    writeContract({
      address: CONFIG.OOGA_REWARDS_ADDRESS,
      abi: OOGA_REWARDS_ABI,
      functionName: 'harvestRewards',
      args: [CONFIG.OOGA_TOKEN_ADDRESS],
    })
  }

  return { oogaBalance, claim, isPending, error }
}
