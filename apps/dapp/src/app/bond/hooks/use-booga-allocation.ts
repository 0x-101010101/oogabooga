import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import {
  formatBigIntTokenAmount,
  getErrorArray,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useReadContracts } from 'wagmi'

type UseUsageAllocationParams = {
  isAllocation: boolean
  onSuccess?: () => void
  enabled?: boolean
}

export const useBoogaAllocation = ({
  isAllocation,
  onSuccess,
  enabled,
}: UseUsageAllocationParams) => {
  const { address, chainId, OOGA_REWARDS_ADDRESS, BONDED_OOGA_TOKEN_DETAILS } =
    useObConfig()
  const { showErrorToast } = useErrorToast()

  const queryClient = useQueryClient()

  const setConfettiVisible = useOBStore.use.setConfettiVisible()
  const { playOogaBooga } = useObSound()

  const rewardsContract = useMemo(
    () => ({ address: OOGA_REWARDS_ADDRESS, abi: OOGA_REWARDS_ABI }),
    [OOGA_REWARDS_ADDRESS],
  )

  const {
    data: rewardsData,
    refetch,
    error: readAllocationError,
  } = useReadContracts({
    contracts: [
      {
        ...rewardsContract,
        functionName: 'totalAllocation',
      },
      {
        ...rewardsContract,
        functionName: 'usersAllocation',
        args: [address!],
      },
    ],
    query: {
      enabled: !!address && !!chainId && enabled && IS_STAKING_AVAILABLE,
    },
  })

  const formatedAllocationData = useMemo(() => {
    const totalAllocation = Number(
      formatBigIntTokenAmount(
        rewardsData?.[0]?.result,
        BONDED_OOGA_TOKEN_DETAILS?.decimals,
        undefined,
        false,
        6,
      ),
    )

    const usersAllocation = Number(
      formatBigIntTokenAmount(
        rewardsData?.[1]?.result,
        BONDED_OOGA_TOKEN_DETAILS?.decimals,
        undefined,
        false,
        6,
      ),
    )

    return {
      totalAllocation,
      usersAllocation,
      percentage: totalAllocation
        ? roundAmount((usersAllocation / totalAllocation) * 100, 2)
        : 0,
    }
  }, [rewardsData, BONDED_OOGA_TOKEN_DETAILS?.decimals])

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
    if (!amount) {
      showErrorToast('Amount should be greater than 0')

      return
    }

    if (BONDED_OOGA_TOKEN_DETAILS.address && OOGA_REWARDS_ADDRESS) {
      writeContract({
        address: BONDED_OOGA_TOKEN_DETAILS.address,
        abi: BOOGA_ABI,
        functionName: isAllocation ? 'allocate' : 'deallocate',
        args: [
          OOGA_REWARDS_ADDRESS,
          amount,
          '0x', // empty data
        ],
      })
    } else {
      showErrorToast('Cannot allocate rewards on this chain')
    }
  }

  return { allocationData: formatedAllocationData, allocate, isPending, error }
}
