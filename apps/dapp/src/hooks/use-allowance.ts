import type { Token } from '@/api/ob-api/types'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { MAX_UINT256_MINUS_ONE } from '@/lib/constants'
import { getErrorArray } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useAccount, useReadContract } from 'wagmi'

const REFETCH_INTERVAL = 1000

type UseAllowanceParams = {
  token: Token | undefined
  amount: bigint
  contractAddress?: Address
  enabled?: boolean
}

export const useAllowance = ({
  token,
  amount,
  contractAddress,
  enabled = true,
}: UseAllowanceParams) => {
  const queryClient = useQueryClient()
  const { address } = useAccount()
  const { showErrorToast } = useErrorToast()
  const [refetchInterval, setRefetchInterval] = useState<
    typeof REFETCH_INTERVAL | false
  >(false)

  const {
    data: allowanceData,
    isFetching: isAllowanceFetching,
    refetch,
    error: readAllowanceError,
  } = useReadContract({
    address: token?.address,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [address!, contractAddress!],
    query: {
      refetchInterval,
      enabled:
        !token?.isNative &&
        !!address &&
        !!contractAddress &&
        enabled &&
        !!token,
    },
  })

  const errors = useMemo(
    () => getErrorArray(readAllowanceError),
    [readAllowanceError],
  )
  useToastMessages({ type: 'apiError', errors })

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: () => {
      refetch()
      setRefetchInterval(REFETCH_INTERVAL)
      queryClient.invalidateQueries({ queryKey: ['estimateGas'] })
    },
    successMessage: 'Approval successful!',
  })

  const requestAllowance = () => {
    if (token) {
      writeContract({
        address: token.address,
        abi: erc20Abi,
        functionName: 'approve',
        // uint256 max value - 1
        args: [contractAddress ?? '0x', MAX_UINT256_MINUS_ONE],
      })
    } else {
      showErrorToast('Cannot approve allowance for an undefined token')
    }
  }

  const isSufficientAllowance =
    token?.isNative || (allowanceData ?? Number.MAX_SAFE_INTEGER) >= amount

  useEffect(() => {
    if (refetchInterval && isSufficientAllowance) {
      setRefetchInterval(false)
    }
  }, [isSufficientAllowance, refetchInterval])

  return {
    isSufficientAllowance,
    isAllowanceFetching,
    requestAllowance,
    isPending,
    error,
    refetchAllowance: refetch,
  }
}
