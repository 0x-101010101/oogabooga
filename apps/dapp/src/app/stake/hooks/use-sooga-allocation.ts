import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { getErrorArray, isBerachain } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useAccount, useChainId, useReadContract } from 'wagmi'

type UseUsageAllocationParams = {
  isAllocation: boolean
  onSuccess?: () => void
}

export const useSoogaAllocation = ({
  isAllocation,
  onSuccess,
}: UseUsageAllocationParams) => {
  const { address } = useAccount()
  const chainId = useChainId()

  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const {
    data: allocationData,
    error: readAllocationError,
    refetch,
  } = useReadContract({
    address: CONFIG.SOOGA_TOKEN_ADDRESS,
    abi: SOOGA_ABI,
    functionName: 'getUsageAllocation',
    args: [address!, CONFIG.OOGA_REWARDS_ADDRESS],
    query: {
      enabled: !!address && isBerachain(chainId),
    },
  })

  const errors = useMemo(
    () => getErrorArray(readAllocationError),
    [readAllocationError],
  )
  useToastMessages({ type: 'apiError', errors })

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: `Successfully ${isAllocation ? '' : 'de'}allocated ${isAllocation ? 'to' : 'from'} the rewards module!`,
    onSuccess: () => {
      refetch()
      onSuccess?.()
      queryClient.invalidateQueries({ queryKey: ['balance'] })

      if (isAllocation) {
        setConfettiVisible(true)
        playOogaBooga()
      }
    },
  })

  const allocate = (amount: bigint) => {
    if (!amount) return

    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS,
      abi: SOOGA_ABI,
      functionName: isAllocation ? 'allocate' : 'deallocate',
      args: [
        CONFIG.OOGA_REWARDS_ADDRESS,
        amount,
        '0x', // empty data
      ],
    })
  }

  return { allocationData, allocate, isPending, error }
}
