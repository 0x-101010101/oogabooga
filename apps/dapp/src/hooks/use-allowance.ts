import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { type Address, erc20Abi } from 'viem'
import { useAccount, useReadContract } from 'wagmi'
import type { Token } from '@/api/ob-api/types'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObWriteContract } from '@/hooks/use-ob-write-contract'
import { useToastMessages } from '@/hooks/use-toast-messages'
import { getErrorArray } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import useEstimateGasFees from './use-estimate-gas-prices'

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

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useEstimateGasFees(usersGasSpeed)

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
      queryClient.invalidateQueries({ queryKey: ['TradeDataGasCost'] })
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
        args: [contractAddress ?? '0x', amount],
        maxPriorityFeePerGas: BigInt(gasFees?.maxPriorityFee ?? 0) ?? undefined,
        maxFeePerGas: gasFees?.maxFee
          ? BigInt(gasFees.maxFee) * 10n
          : undefined,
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
