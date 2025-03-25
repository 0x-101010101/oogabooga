import { CONFIG } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { isArbitrum } from '@/lib/utils'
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
  const { chainId } = useObConfig()

  const {
    data: hash,
    writeContract: originalWriteContract,
    isPending: isWriteContractPending,
    error: writeContractError,
  } = useWriteContract()

  const writeContractWithPriority: typeof originalWriteContract = (
    vars,
    options,
  ) => {
    return originalWriteContract(vars, options)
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
