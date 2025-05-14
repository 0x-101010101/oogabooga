import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { logger } from '@/lib/pino'
import { isExcludedError } from '@/lib/utils'
import { useOBPersistedStore } from '@/store/persisted-store'
import * as Sentry from '@sentry/nextjs'
import { useEffect, useMemo } from 'react'
import { useSendTransaction, useWaitForTransactionReceipt } from 'wagmi'
import useEstimateGasFees from './use-estimate-gas-prices'

type UseObSendTransactionProps = {
  onSuccess?: () => void
  onError?: () => void
  successMessage?: string
  confirmations?: number
}

export const useObSendTransaction = ({
  onSuccess,
  onError,
  successMessage,
  confirmations = 1,
}: UseObSendTransactionProps) => {
  const {
    data: hash,
    isPending: isSendTransactionPending,
    sendTransaction,
    sendTransactionAsync,
    error: sendTransactionError,
  } = useSendTransaction()

  const usersGasSpeed = useOBPersistedStore.use.gasSpeed()
  const gasFees = useEstimateGasFees(usersGasSpeed)

  const sendObTransaction: (
    vars: Parameters<typeof sendTransaction>[0],
    options: Parameters<typeof sendTransaction>[1],
  ) => Promise<void> = async (vars, options) => {
    try {
      await sendTransactionAsync(
        {
          ...vars,
          maxPriorityFeePerGas:
            BigInt(gasFees?.maxPriorityFee ?? 0) ?? undefined,
          maxFeePerGas: gasFees?.maxFee
            ? BigInt(gasFees.maxFee) * 10n
            : undefined,
        },
        options,
      )
    } catch (error) {
      logger.error('Error sending transaction ', error)
    }
  }

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: waitForReceiptError,
  } = useWaitForTransactionReceipt({
    hash,
    pollingInterval: 1000,
    confirmations,
  })

  const isPending = useMemo(
    () => isSendTransactionPending || isConfirming,
    [isConfirming, isSendTransactionPending],
  )

  const error = useMemo(
    () => sendTransactionError || waitForReceiptError,
    [waitForReceiptError, sendTransactionError],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (error && onError) onError()
    if (error && !isExcludedError(error)) {
      Sentry.captureException(error, {
        tags: { source: 'Send transaction' },
        user: {
          hash,
        },
        extra: {
          messageData: error?.message,
          stack: error?.stack,
          name: error?.name,
          cause: error?.cause,
        },
      })
    }
  }, [error])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isConfirmed && onSuccess) {
      onSuccess()
    }
  }, [isConfirmed])

  useTransactionToast({
    isPending: isConfirming,
    error,
    hash,
    isConfirmed: isConfirmed,
    successMessage: successMessage ?? 'Transaction confirmed',
  })

  return {
    sendSwapTransaction: sendObTransaction,
    sendTransaction,
    sendTransactionAsync,
    isPending,
    error,
  }
}
