import { useObConfig } from '@/hooks/use-ob-config'
import { SOOGA_ABI } from '@/lib/abi/sOoga-abi'
import { useMemo } from 'react'
import { useReadContract, useReadContracts } from 'wagmi'

type UseUserRedeemsProps = {
  refetchInterval?: number
}

export const useUserRedeems = ({ refetchInterval }: UseUserRedeemsProps) => {
  const { address, SOOGA_TOKEN_ADDRESS } = useObConfig()

  const {
    data: redeemsLength,
    refetch,
    isLoading: isRedeemsLengthLoading,
    error: redeemsLengthError,
  } = useReadContract({
    address: SOOGA_TOKEN_ADDRESS,
    abi: SOOGA_ABI,
    functionName: 'getUserRedeemsLength',
    args: [address!],
    query: {
      refetchInterval,
      notifyOnChangeProps: 'all',
      enabled: !!address && !!SOOGA_TOKEN_ADDRESS,
    },
  })

  const sOogaContract = useMemo(
    () => ({
      address: SOOGA_TOKEN_ADDRESS,
      abi: SOOGA_ABI,
    }),
    [SOOGA_TOKEN_ADDRESS],
  )

  const {
    data: redeemsData,
    error: redeemsError,
    isLoading: isRedeemsLoading,
  } = useReadContracts({
    contracts: Array.from(
      { length: Number.parseInt(redeemsLength?.toString() || '0') },
      (_, index) => ({
        ...sOogaContract,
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
