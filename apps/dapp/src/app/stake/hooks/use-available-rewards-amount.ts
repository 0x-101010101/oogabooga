import { CONFIG } from '@/config/env'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import { getErrorArray, isBerachain } from '@/lib/utils'
import { useMemo } from 'react'
import { useAccount, useChainId, useReadContract } from 'wagmi'

type UseAvailableRewardsAmountProps = {
  refetchInterval?: number
}

export const useAvailableRewardsAmount = ({
  refetchInterval,
}: UseAvailableRewardsAmountProps) => {
  const { address } = useAccount()
  const chainId = useChainId()

  const {
    data: rewardsAmount,
    refetch,
    error: oogaBoogaTokenRewardsAmountError,
    isPending,
  } = useReadContract({
    address: CONFIG.OOGA_REWARDS_ADDRESS,
    abi: OOGA_REWARDS_ABI,
    functionName: 'pendingRewardsAmount',
    args: [CONFIG.OOGA_TOKEN_ADDRESS, address!],
    query: {
      enabled: !!address && isBerachain(chainId),
      refetchInterval,
    },
  })

  const errors = useMemo(
    () => getErrorArray(oogaBoogaTokenRewardsAmountError),
    [oogaBoogaTokenRewardsAmountError],
  )
  useToastMessages({ type: 'apiError', errors })

  return {
    rewardsAmount,
    isPending,
    refetch,
    errors,
  }
}
