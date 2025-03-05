import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { useToastDuration } from '@/hooks/swap/use-toast-duration'
import { MAX_LOADING_DURATION } from '@/lib/constants'
import type { SwapReceipt } from '@/lib/types'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'

export const useSwapToasts = () => {
  const swapReceipts = useOBStore.use.swapReceipts()

  const setSuccessModalVisible = useOBStore.use.setIsTradeAnalysisModalVisible()
  const setCurrentSwapReceipt = useOBStore.use.setTradeAnalysisSwapReceipt()

  const { toast } = useToast()

  const [prevSwapReceipts, setPrevSwapReceipts] = useState([...swapReceipts])
  const [confirmedReceipt, setConfirmedReceipt] = useState<
    SwapReceipt | undefined
  >(undefined)
  const [pendingReceipts, setPendingReceipts] = useState<any[]>([])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (swapReceipts.length === 0) return

    const changedIsPending = swapReceipts.filter((receipt) => {
      const prevReceipt = prevSwapReceipts.find(
        (prevReceipt) => prevReceipt.hash === receipt.hash,
      )
      return prevReceipt && prevReceipt.isPending !== receipt.isPending
    })

    const changedIsConfirmed = swapReceipts.filter((receipt) => {
      const prevReceipt = prevSwapReceipts.find(
        (prevReceipt) => prevReceipt.hash === receipt.hash,
      )
      return prevReceipt && prevReceipt.isConfirmed !== receipt.isConfirmed
    })

    setPrevSwapReceipts([...swapReceipts])
    setConfirmedReceipt(changedIsConfirmed[0])

    if (changedIsPending.length > 0) {
      if (changedIsPending[0].isPending) {
        const currentToast = toast({
          description: Toast({
            hash: changedIsPending[0].hash,
            type: 'pending',
          }),
          duration: MAX_LOADING_DURATION,
        })
        setPendingReceipts((prev) => [
          ...prev,
          { ...currentToast, hash: changedIsPending[0].hash },
        ])
      } else {
        const pendingReceipt = pendingReceipts.find(
          (receipt) => receipt.hash === changedIsPending[0].hash,
        )
        if (pendingReceipt) {
          pendingReceipt.dismiss()
          setPendingReceipts((prev) =>
            prev.filter((receipt) => receipt.hash !== changedIsPending[0].hash),
          )
        }
      }
    }
  }, [swapReceipts])

  const { duration } = useToastDuration()
  //biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!confirmedReceipt) return

    const successMessage = `Swapped ${formatBigIntTokenAmount(confirmedReceipt.fromTokenAmount, confirmedReceipt.fromToken?.decimals, confirmedReceipt.fromToken?.symbol, true)} for ${formatBigIntTokenAmount(confirmedReceipt.toTokenAmount, confirmedReceipt.toToken?.decimals, confirmedReceipt.toToken?.symbol, true)}`

    toast({
      description: Toast({
        headerMessage: successMessage,
        hash: confirmedReceipt.hash,
        type: 'success',
        tokenInfo: confirmedReceipt.toToken,
        ...(confirmedReceipt.screenshot && {
          action: () => {
            setCurrentSwapReceipt(confirmedReceipt)
            setSuccessModalVisible(true)
          },
        }),
      }),
      duration,
    })
  }, [confirmedReceipt])
}
