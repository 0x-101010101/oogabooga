import { IS_DEV_ENV } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { logger } from '@/lib/pino'
import { isBerachainMainnet, isExcludedError } from '@/lib/utils'
import * as Sentry from '@sentry/nextjs'
import { useEffect, useMemo } from 'react'
import {
  useEstimateFeesPerGas,
  useSendTransaction,
  useWaitForTransactionReceipt,
} from 'wagmi'

type UseObSendTransactionProps = {
  onSuccess?: () => void
  successMessage?: string
}

export const useObSendTransaction = ({
  onSuccess,
  successMessage,
}: UseObSendTransactionProps) => {
  const { chainId } = useObConfig()
  const {
    data: hash,
    isPending: isSendTransactionPending,
    sendTransaction,
    sendTransactionAsync,
    error: sendTransactionError,
  } = useSendTransaction()

  const { data: priorityFees } = useEstimateFeesPerGas({
    query: { enabled: IS_DEV_ENV ? !!chainId : isBerachainMainnet(chainId) },
  })

  const sendObTransaction: (
    vars: Parameters<typeof sendTransaction>[0],
    options: Parameters<typeof sendTransaction>[1],
  ) => Promise<void> = async (vars, options) => {
    try {
      await sendTransactionAsync(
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
    isPending,
    error,
  }
}
