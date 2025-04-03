import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import { getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { erc20Abi } from 'viem'
import { useReadContract } from 'wagmi'

export const useClaim = () => {
  const { address, chainId, OOGA_TOKEN_ADDRESS, OOGA_REWARDS_ADDRESS } =
    useObConfig()
  const queryClient = useQueryClient()
  const { showErrorToast } = useErrorToast()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const {
    data: oogaBalance,
    refetch: refetchOogaBalance,
    error: readOogaBalanceError,
  } = useReadContract({
    address: OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address!],
    query: {
      enabled: !!address && !!chainId && IS_STAKING_AVAILABLE,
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
    if (OOGA_REWARDS_ADDRESS && OOGA_TOKEN_ADDRESS) {
      writeContract({
        address: OOGA_REWARDS_ADDRESS,
        abi: OOGA_REWARDS_ABI,
        functionName: 'harvestRewards',
        args: [OOGA_TOKEN_ADDRESS],
      })
    } else {
      showErrorToast('Cannot claim rewards on this chain')
    }
  }

  return { oogaBalance, claim, isPending, error }
}
