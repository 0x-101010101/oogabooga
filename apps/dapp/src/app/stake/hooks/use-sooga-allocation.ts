import { CONFIG } from '@/config/env'
import { useObSound } from '@/hooks/use-ob-sound'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { STAKED_OOGA_TOKEN_DETAILS } from '@/lib/constants'
import {
  formatBigIntTokenAmount,
  getErrorArray,
  isBerachain,
  roundAmount,
} from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useAccount, useChainId, useReadContracts } from 'wagmi'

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

  const rewardsContract = useMemo(
    () => ({ address: CONFIG.OOGA_REWARDS_ADDRESS, abi: OOGA_REWARDS_ABI }),
    [],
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
      enabled: !!address && isBerachain(chainId),
    },
  })

  const formatedAllocationData = useMemo(() => {
    const totalAllocation = Number(
      formatBigIntTokenAmount(
        rewardsData?.[0]?.result,
        STAKED_OOGA_TOKEN_DETAILS.decimals,
        undefined,
        false,
        2,
      ),
    )

    const usersAllocation = Number(
      formatBigIntTokenAmount(
        rewardsData?.[1]?.result,
        STAKED_OOGA_TOKEN_DETAILS.decimals,
        undefined,
        false,
        2,
      ),
    )

    return {
      totalAllocation,
      usersAllocation,
      percentage: totalAllocation
        ? roundAmount((usersAllocation / totalAllocation) * 100, 2)
        : 0,
    }
  }, [rewardsData])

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

  return { allocationData: formatedAllocationData, allocate, isPending, error }
}
