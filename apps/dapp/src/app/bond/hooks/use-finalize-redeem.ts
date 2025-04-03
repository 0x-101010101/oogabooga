import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'
import { getErrorArray } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { erc20Abi } from 'viem'
import { useReadContract } from 'wagmi'

type useFinalizeRedeemParams = {
  onSuccess?: () => void
}

export const useFinalizeRedeem = ({ onSuccess }: useFinalizeRedeemParams) => {
  const { address, BONDED_OOGA_TOKEN_DETAILS, OOGA_TOKEN_ADDRESS } =
    useObConfig()
  const { showErrorToast } = useErrorToast()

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
    address: OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address!],
    query: {
      enabled: !!address && !!OOGA_TOKEN_ADDRESS && IS_STAKING_AVAILABLE,
    },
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
    if (BONDED_OOGA_TOKEN_DETAILS) {
      writeContract({
        address: BONDED_OOGA_TOKEN_DETAILS.address,
        abi: BOOGA_ABI,
        functionName: 'finalizeRedeem',
        args: [BigInt(index)],
      })
    } else {
      showErrorToast('Can not claim bOoga token on this chain')
    }
  }

  return { oogaBalance, claim, isPending, error }
}
