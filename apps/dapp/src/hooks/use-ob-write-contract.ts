import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { useEffect, useMemo } from 'react'
import { useWaitForTransactionReceipt, useWriteContract } from 'wagmi'

type useObWriteContractProps = {
  onSuccess?: () => void
  successMessage?: string
}

export const useObWriteContract = ({
  onSuccess,
  successMessage,
}: useObWriteContractProps) => {
  const {
    data: hash,
    writeContract,
    isPending: isWriteContractPending,
    error: writeContractError,
  } = useWriteContract()

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: waitForReceiptError,
  } = useWaitForTransactionReceipt({
    hash,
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
    writeContract,
    isPending,
    error,
  }
}
