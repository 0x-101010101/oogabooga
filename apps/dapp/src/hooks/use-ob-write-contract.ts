import { CONFIG } from '@/config/env'
import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { isArbitrum } from '@/lib/utils'
import { useEffect, useMemo } from 'react'
import {
  useAccount,
  useEstimateFeesPerGas,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'

type useObWriteContractProps = {
  onSuccess?: () => void
  successMessage?: string
}

export const useObWriteContract = ({
  onSuccess,
  successMessage,
}: useObWriteContractProps) => {
  const { chainId } = useAccount()

  const {
    data: hash,
    writeContract: originalWriteContract,
    isPending: isWriteContractPending,
    error: writeContractError,
  } = useWriteContract()

  const { data: priorityFees } = useEstimateFeesPerGas()

  const writeContractWithPriority: typeof originalWriteContract = (
    vars,
    options,
  ) => {
    return originalWriteContract(
      {
        ...vars,
        maxPriorityFeePerGas: priorityFees
          ? (priorityFees.maxPriorityFeePerGas * 15n) / 10n
          : undefined,
        maxFeePerGas: priorityFees
          ? (priorityFees.maxFeePerGas * 15n) / 10n
          : undefined,
      },
      options,
    )
  }

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: waitForReceiptError,
  } = useWaitForTransactionReceipt({
    hash,
    pollingInterval: 1000,
  })

  const isPending = useMemo(
    () => isWriteContractPending || isConfirming,
    [isWriteContractPending, isConfirming],
  )

  const error = useMemo(
    () => writeContractError || waitForReceiptError,
    [waitForReceiptError, writeContractError],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isConfirmed) {
      onSuccess?.()
    }
  }, [isConfirmed])

  useTransactionToast({
    isPending: isConfirming,
    error,
    hash,
    isConfirmed,
    successMessage,
  })

  return {
    writeContract:
      CONFIG.IS_PRIORITY_TRANSACTIONS && !isArbitrum(chainId)
        ? writeContractWithPriority
        : originalWriteContract,
    isPending,
    error,
  }
}
