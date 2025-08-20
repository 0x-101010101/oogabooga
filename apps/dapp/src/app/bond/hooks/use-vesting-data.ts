import { useMemo } from 'react'
import { useReadContracts } from 'wagmi'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'

export const useVestingData = () => {
  const { BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  const oogaRewardsContract = useMemo(
    () => ({
      address: BONDED_OOGA_TOKEN_DETAILS.address,
      abi: BOOGA_ABI,
    }),
    [BONDED_OOGA_TOKEN_DETAILS.address],
  )

  const { data } = useReadContracts({
    query: {
      enabled: !!BONDED_OOGA_TOKEN_DETAILS.address && IS_STAKING_AVAILABLE,
    },
    contracts: [
      {
        ...oogaRewardsContract,
        functionName: 'minRedeemRatio',
      },
      {
        ...oogaRewardsContract,
        functionName: 'maxRedeemRatio',
      },
      {
        ...oogaRewardsContract,
        functionName: 'minRedeemDuration',
      },
      {
        ...oogaRewardsContract,
        functionName: 'maxRedeemDuration',
      },
    ],
  })

  const [
    minRedeemRatioObj,
    maxRedeemRatioObj,
    minRedeemDurationObj,
    maxRedeemDurationObj,
  ] = data ?? []

  const minRedeemRatio = minRedeemRatioObj?.result ?? 0n
  const maxRedeemRatio = maxRedeemRatioObj?.result ?? 0n
  const minRedeemDuration = minRedeemDurationObj?.result ?? 0n
  const maxRedeemDuration = maxRedeemDurationObj?.result ?? 0n

  return {
    minRedeemRatio: Number.parseInt(minRedeemRatio.toString(), 10),
    maxRedeemRatio: Number.parseInt(maxRedeemRatio.toString(), 10),
    minRedeemDuration: Number.parseInt(minRedeemDuration.toString(), 10),
    maxRedeemDuration: Number.parseInt(maxRedeemDuration.toString(), 10),
  }
}
