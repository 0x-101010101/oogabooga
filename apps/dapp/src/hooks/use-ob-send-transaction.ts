import { takeSvgScreenShot } from '@/components/token-route/sankey/sankey-helpers'
import { CONFIG } from '@/config/env'
import { useTransactionToast } from '@/hooks/use-transaction-toast'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { logger } from '@/lib/pino'
import type { Competitor, SwapReceipt } from '@/lib/types'
import { formatBigIntTokenAmount, isExcludedError } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import * as Sentry from '@sentry/nextjs'
import { useEffect, useMemo, useState } from 'react'
import { parseEventLogs } from 'viem'
import {
  useEstimateFeesPerGas,
  useSendTransaction,
  useWaitForTransactionReceipt,
} from 'wagmi'

type UseObSendTransactionProps = {
  onSuccess?: () => void
  successMessage?: string
  isSwapTransaction?: boolean
}

export const useObSendTransaction = ({
  onSuccess,
  successMessage,
  isSwapTransaction,
}: UseObSendTransactionProps) => {
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const addSwapReceipt = useOBStore.use.addSwapReceipt()
  const updateSwapReceipt = useOBStore.use.updateSwapReceipt()

  const [transactionSuccessMessage, setTransactionSuccessMessage] = useState<
    string | undefined
  >(successMessage)

  const [isSwapTransactionConfirmed, setIsSwapTransactionConfirmed] =
    useState<boolean>(false)
  const [isSwapTransactionConfirming, setIsSwapTransactionConfirming] =
    useState(false)

  const {
    data: hash,
    isPending: isSendTransactionPending,
    sendTransaction,
    sendTransactionAsync,
    error: sendTransactionError,
  } = useSendTransaction()

  const { data: priorityFees } = useEstimateFeesPerGas()

  // Increase gas by 50% to increase speed
  const sendPrioritizedTransaction: typeof sendTransactionAsync = async (
    vars,
    options,
  ) => {
    if (CONFIG.ENABLE_HIGH_PRIORITY_TRANSACTIONS) {
      return sendTransactionAsync(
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
    } else {
      return sendTransactionAsync(vars, options)
    }
  }

  const sendObTransaction: (
    vars: Parameters<typeof sendTransaction>[0],
    competitors: Competitor[] | undefined,
    options: Parameters<typeof sendTransaction>[1],
  ) => Promise<void> = async (vars, competitors, options) => {
    try {
      const swapReceipt: SwapReceipt = { competitors }

      const chartElement = document.getElementById(
        'sankey-chart-route',
      ) as HTMLDivElement | null

      swapReceipt.screenshot = await takeSvgScreenShot(chartElement)

      const hash = await sendPrioritizedTransaction(vars, options)

      if (hash) {
        swapReceipt.hash = hash
        addSwapReceipt(swapReceipt)
      }
    } catch (error) {
      logger.error('Error sending transaction ', error)
    }
  }

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: waitForReceiptError,
  } = useWaitForTransactionReceipt({
    hash,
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
        tags: { source: 'SendSwapTransaction' },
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
    if (!isConfirmed) {
      setIsSwapTransactionConfirmed(false)
      return
    }

    onSuccess?.()

    if (isSwapTransaction) {
      if (!receipt?.logs) return

      const receiptData = parseEventLogs({
        abi: ObRouterAbi,
        strict: true,
        logs: receipt.logs,
      })

      if (!receiptData) return

      let builtSuccessMessage
      const eventName = receiptData[0].eventName
      if (eventName === 'Swap') {
        builtSuccessMessage = `Swapped ${formatBigIntTokenAmount(receiptData[0].args.inputAmount, fromToken.decimals, fromToken.symbol, true)} for ${formatBigIntTokenAmount(receiptData[0].args.amountOut, toToken.decimals, toToken.symbol, true)}`
        updateSwapReceipt({
          hash: receipt.transactionHash,
          fromToken,
          fromTokenAmount: receiptData[0].args.inputAmount,
          toToken,
          toTokenAmount: receiptData[0].args.amountOut,
        })
      } else {
        logger.error('Unknown event name', receiptData[0])
      }

      setTransactionSuccessMessage(builtSuccessMessage)
      setIsSwapTransactionConfirmed(true)
      setIsSwapTransactionConfirming(false)
    }
  }, [isConfirmed])

  useEffect(() => {
    if (isConfirming) {
      setIsSwapTransactionConfirming(true)
    }
  }, [isConfirming])

  useEffect(() => {
    if (waitForReceiptError) {
      setIsSwapTransactionConfirming(false)
    }
  }, [waitForReceiptError])

  useTransactionToast({
    isPending: isSwapTransaction ? isSwapTransactionConfirming : isConfirming,
    error,
    hash,
    isConfirmed: isSwapTransaction ? isSwapTransactionConfirmed : isConfirmed,
    successMessage: transactionSuccessMessage,
    isSwapTransaction,
  })

  return {
    sendTransaction: sendObTransaction,
    isPending,
    error,
  }
}
