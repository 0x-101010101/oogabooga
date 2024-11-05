import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { IS_DEV_ENV } from '@/config/env'
import {
  EXCLUDED_ERROR_MESSAGES,
  MAX_LOADING_DURATION,
  TRANSACTION_ERROR_MESSAGE,
  USER_REJECTED_ERROR_MESSAGE,
} from '@/lib/constants'
import { logger } from '@/lib/pino'
import type { SwapReceipt } from '@/lib/types'
import { isExcludedError } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useAddRecentTransaction } from '@rainbow-me/rainbowkit'
import type {
  SendTransactionErrorType,
  WaitForTransactionReceiptErrorType,
  WriteContractErrorType,
} from '@wagmi/core'
import { useEffect, useState } from 'react'
import { arbitrum, arbitrumSepolia } from 'viem/chains'
import { useAccount } from 'wagmi'

type UseTransactionToastParams = {
  isPending: boolean
  error:
    | WaitForTransactionReceiptErrorType
    | SendTransactionErrorType
    | WriteContractErrorType
    | Error
    | null
    | undefined
  hash?: `0x${string}` | undefined
  isConfirmed?: boolean
  successMessage?: string
  isSwapTransaction?: boolean
}

type ToastObj = {
  id: string
  dismiss: () => void
  update: (props: any) => void
}

export const useTransactionToast = ({
  isPending,
  error,
  hash,
  isConfirmed,
  successMessage,
  isSwapTransaction,
}: UseTransactionToastParams) => {
  const addRecentTransaction = useAddRecentTransaction()

  const toToken = useOBStore.use.toToken()
  const { toast } = useToast()

  const { chainId } = useAccount()

  const [currentToast, setCurrentToast] = useState<ToastObj | undefined>(
    undefined,
  )
  const [currentErrorToast, setCurrentErrorToast] = useState<
    ToastObj | undefined
  >(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (hash && isSwapTransaction)
      addRecentTransaction({
        hash,
        description: successMessage ?? TRANSACTION_ERROR_MESSAGE,
      })
  }, [hash, isSwapTransaction, successMessage])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isPending) {
      const currentToast = toast({
        description: Toast({
          hash,
          type: 'pending',
        }),
        duration: MAX_LOADING_DURATION,
      })

      setCurrentToast(currentToast)
    } else {
      if (currentToast) {
        currentToast.dismiss()
      }
    }
  }, [isPending])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (error && !isExcludedError(error)) {
      if (currentErrorToast) {
        currentErrorToast.dismiss()
      }

      logger.error({ error })
      const currentToast = toast({
        variant: 'destructive',
        description: Toast({
          text: TRANSACTION_ERROR_MESSAGE,
          hash,
          type: 'error',
        }),
      })
      setCurrentErrorToast(currentToast)
    } else if (
      error &&
      (error as { shortMessage: string })?.shortMessage?.includes(
        EXCLUDED_ERROR_MESSAGES[0],
      )
    ) {
      toast({
        description: Toast({
          text: USER_REJECTED_ERROR_MESSAGE,
          type: 'warning',
        }),
      })
    }
  }, [error])

  const setSuccessModalVisible = useOBStore.use.setIsTradeAnalysisModalVisible()
  const setCurrentSwapReceipt = useOBStore.use.setTradeAnalysisSwapReceipt()
  const swapReceipts = useOBStore.use.swapReceipts()

  const showTradeAnalysisPopup = () => {
    const swapReceipt = swapReceipts.find(
      (receipt) => receipt.hash === hash,
    ) as SwapReceipt

    if (swapReceipt) {
      setCurrentSwapReceipt(swapReceipt)
      setSuccessModalVisible(true)
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (isConfirmed) {
      toast({
        description: Toast({
          isArbitrum: IS_DEV_ENV
            ? chainId === arbitrumSepolia.id
            : chainId === arbitrum.id,
          hash,
          type: 'success',
          ...(successMessage && { headerMessage: successMessage }),
          ...(isSwapTransaction && { tokenInfo: toToken }),
          ...(isSwapTransaction && {
            action: () => {
              showTradeAnalysisPopup()
            },
          }),
        }),
        duration: MAX_LOADING_DURATION,
      })
    }
  }, [isConfirmed])
}
