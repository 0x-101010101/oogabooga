import { config } from '@/components/providers/providers'
import { useErrorToast } from '@/hooks/use-error-toast'
import { useObConfig } from '@/hooks/use-ob-config'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { logger } from '@/lib/pino'
import { useOBStore } from '@/store/store'
import { waitForTransactionReceipt } from '@wagmi/core'
import { useEffect, useState } from 'react'
import { parseEventLogs } from 'viem'

type UseWaitForSwapReceiptParams = {
  onSuccess: (isNative: boolean) => void
}

export const useWaitForSwapReceipt = ({
  onSuccess,
}: UseWaitForSwapReceiptParams) => {
  const { showErrorToast } = useErrorToast()
  const swapReceipts = useOBStore.use.swapReceipts()

  const toggleIsPending = useOBStore.use.toggleSwapReceiptPending()
  const toggleIsConfirmed = useOBStore.use.toggleSwapReceiptConfirmed()
  const updateSwapReceipt = useOBStore.use.updateSwapReceipt()
  const shownSwapReceiptIndex = useOBStore.use.shownSwapReceiptIndex()
  const setShownSwapReceiptIndex = useOBStore.use.setShownSwapReceiptIndex()

  const { chainId } = useObConfig()

  const [isTransactionPending, setIsTransactionPending] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const currentSwapReceiptIndex = swapReceipts.length - 1
    if (
      swapReceipts.length === 0 ||
      shownSwapReceiptIndex === currentSwapReceiptIndex
    )
      return

    const swapReceipt = swapReceipts[currentSwapReceiptIndex]
    setShownSwapReceiptIndex(currentSwapReceiptIndex)

    if (swapReceipt.hash) {
      setIsTransactionPending(true)
      toggleIsPending(swapReceipt.hash)

      const waitForReceipt = waitForTransactionReceipt(config, {
        chainId,
        hash: swapReceipt.hash,
        pollingInterval: 1000,
        retryCount: 10,
        retryDelay: 6000,
      })

      waitForReceipt
        .then((receipt) => {
          const hash = receipt.transactionHash

          const receiptData = parseEventLogs({
            abi: ObRouterAbi,
            strict: true,
            logs: receipt.logs,
          })

          const eventName = receiptData[0].eventName

          if (eventName === 'Swap') {
            updateSwapReceipt({
              hash: receipt.transactionHash,
              fromTokenAmount: receiptData[0].args.inputAmount,
              toTokenAmount: receiptData[0].args.amountOut,
            })
          } else {
            logger.error('Unknown event name', receiptData[0])
          }

          toggleIsConfirmed(hash)
          toggleIsPending(hash)
          onSuccess(!!swapReceipt.fromToken?.isNative)
          setIsTransactionPending(false)
        })
        .catch((_e) => {
          toggleIsPending(swapReceipt.hash!)

          showErrorToast(
            'Transaction failed. Please check the explorer for more details.',
            'error',
            swapReceipt.hash,
            'Transaction failed',
          )
          setIsTransactionPending(false)
        })
    }
  }, [swapReceipts.length])

  return { isTransactionPending }
}
