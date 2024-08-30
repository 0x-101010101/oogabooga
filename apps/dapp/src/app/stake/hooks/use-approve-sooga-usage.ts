import { CONFIG } from '@/config/env'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { OOGA_TOKEN_DETAILS } from '@/lib/constants'
import { useMemo } from 'react'
import { parseUnits } from 'viem'
import { useAccount, useReadContract } from 'wagmi'

export const useApproveSoogaUsage = () => {
  const { address } = useAccount()

  const stakeForm = useStakeFormContext()

  const sOogaAmount = stakeForm.watch('stakedTokenAmount')
  const amount = useMemo(
    () => parseUnits(sOogaAmount, OOGA_TOKEN_DETAILS.decimals),
    [sOogaAmount],
  )

  const { data: usageData, refetch } = useReadContract({
    address: CONFIG.SOOGA_TOKEN_ADDRESS,
    abi: SOOGA_ABI,
    functionName: 'getUsageApproval',
    args: [address!, CONFIG.OOGA_REWARDS_ADDRESS],
    query: {
      enabled: !!address && !!CONFIG.OOGA_REWARDS_ADDRESS,
    },
  })

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: 'Allocation approval success!',
    onSuccess: refetch,
  })

  const approveUsage = (amount: bigint) => {
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS,
      abi: SOOGA_ABI,
      functionName: 'approveUsage',
      args: [CONFIG.OOGA_REWARDS_ADDRESS, amount],
    })
  }

  const isSufficientUsageAllowance =
    (usageData ?? Number.MAX_SAFE_INTEGER) >= amount && usageData !== 0n

  return { isSufficientUsageAllowance, approveUsage, isPending, error }
}
