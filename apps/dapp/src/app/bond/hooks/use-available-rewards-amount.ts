import { useMemo } from 'react'
import { useReadContract } from 'wagmi'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { OOGA_REWARDS_ABI } from '@/lib/abi/ooga-rewards-abi'
import { getErrorArray } from '@/lib/utils'

type UseAvailableRewardsAmountProps = {
  refetchInterval?: number
  enabled: boolean
}

export const useAvailableRewardsAmount = ({
  refetchInterval,
  enabled,
}: UseAvailableRewardsAmountProps) => {
  const { address, OOGA_REWARDS_ADDRESS, chainId, OOGA_TOKEN_ADDRESS } =
    useObConfig()

  const {
    data: rewardsAmount,
    refetch,
    error: oogaBoogaTokenRewardsAmountError,
    isPending,
  } = useReadContract({
    address: OOGA_REWARDS_ADDRESS,
    abi: OOGA_REWARDS_ABI,
    functionName: 'pendingRewardsAmount',
    args: [OOGA_TOKEN_ADDRESS!, address!],
    query: {
      enabled:
        !!address &&
        !!chainId &&
        !!OOGA_REWARDS_ADDRESS &&
        enabled &&
        IS_STAKING_AVAILABLE,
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
