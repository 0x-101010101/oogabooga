import type { Token } from '@/api/ob-api/types'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { MAX_UINT256_MINUS_ONE } from '@/lib/constants'
import { getErrorArray } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useAccount, useReadContract } from 'wagmi'

type UseAllowanceParams = {
  token: Token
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

  const {
    data: allowanceData,
    isFetching: isAllowanceFetching,
    refetch,
    error: readAllowanceError,
  } = useReadContract({
    address: token.address,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [address!, contractAddress!],
    query: {
      enabled: !token.isNative && !!address && !!contractAddress && enabled,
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
      queryClient.invalidateQueries({ queryKey: ['estimateGas'] })
    },
    successMessage: 'Approval successful!',
  })

  const requestAllowance = () => {
    writeContract({
      address: token.address,
      abi: erc20Abi,
      functionName: 'approve',
      // uint256 max value - 1
      args: [contractAddress ?? '0x', MAX_UINT256_MINUS_ONE],
    })
  }

  const isSufficientAllowance =
    token.isNative || (allowanceData ?? Number.MAX_SAFE_INTEGER) >= amount

  return {
    isSufficientAllowance,
    isAllowanceFetching,
    requestAllowance,
    isPending,
    error,
    refetchAllowance: refetch,
  }
}
