import { useMemo } from 'react'
import { useReadContract, useReadContracts } from 'wagmi'
import { IS_STAKING_AVAILABLE } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { BOOGA_ABI } from '@/lib/abi/bOoga-abi'

type UseUserRedeemsProps = {
  refetchInterval?: number
}

export const useUserRedeems = ({ refetchInterval }: UseUserRedeemsProps) => {
  const { address, BONDED_OOGA_TOKEN_DETAILS } = useObConfig()

  const {
    data: redeemsLength,
    refetch,
    isLoading: isRedeemsLengthLoading,
    error: redeemsLengthError,
  } = useReadContract({
    address: BONDED_OOGA_TOKEN_DETAILS.address,
    abi: BOOGA_ABI,
    functionName: 'getUserRedeemsLength',
    args: [address!],
    query: {
      refetchInterval,
      notifyOnChangeProps: 'all',
      enabled:
        !!address &&
        !!BONDED_OOGA_TOKEN_DETAILS.address &&
        IS_STAKING_AVAILABLE,
    },
  })

  const bOogaContract = useMemo(
    () => ({
      address: BONDED_OOGA_TOKEN_DETAILS.address,
      abi: BOOGA_ABI,
    }),
    [BONDED_OOGA_TOKEN_DETAILS.address],
  )

  const {
    data: redeemsData,
    error: redeemsError,
    isLoading: isRedeemsLoading,
  } = useReadContracts({
    contracts: Array.from(
      { length: Number.parseInt(redeemsLength?.toString() || '0', 10) },
      (_, index) => ({
        ...bOogaContract,
        functionName: 'getUserRedeem',
        args: [address!, index],
      }),
    ),
    query: {
      enabled: !!redeemsLength && !!address,
    },
  })

  const errors = useMemo(() => {
    const errorList = []
    if (redeemsError) errorList.push(redeemsError)
    if (redeemsLengthError) errorList.push(redeemsLengthError)
    return errorList
  }, [redeemsError, redeemsLengthError])
  return {
    redeems: Array.isArray(redeemsData)
      ? // @ts-ignore
        redeemsData.map(({ result }) => result as [bigint, bigint, bigint])
      : [],
    refetch,
    isPending: isRedeemsLengthLoading || isRedeemsLoading,
    errors,
  }
}
