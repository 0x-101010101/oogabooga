import { useObConfig } from '@/hooks/use-ob-config'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { useMemo } from 'react'
import { useReadContracts } from 'wagmi'

export const useVestingData = () => {
  const { SOOGA_TOKEN_ADDRESS } = useObConfig()

  const oogaRewardsContract = useMemo(
    () => ({
      address: SOOGA_TOKEN_ADDRESS,
      abi: SOOGA_ABI,
    }),
    [SOOGA_TOKEN_ADDRESS],
  )

  const { data } = useReadContracts({
    query: {
      enabled: !!SOOGA_TOKEN_ADDRESS,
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
    minRedeemRatio: Number.parseInt(minRedeemRatio.toString()),
    maxRedeemRatio: Number.parseInt(maxRedeemRatio.toString()),
    minRedeemDuration: Number.parseInt(minRedeemDuration.toString()),
    maxRedeemDuration: Number.parseInt(maxRedeemDuration.toString()),
  }
}
