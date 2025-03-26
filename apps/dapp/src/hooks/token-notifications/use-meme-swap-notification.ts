import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { MAX_SUCCESS_TOAST_DURATION } from '@/lib/constants'
import type { ToastObj } from '@/lib/types'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'
import { type Abi, parseAbi } from 'viem'
import { useReadContracts } from 'wagmi'

const MEMESWAP_FUNCTION_ABI = {
  abi: parseAbi([
    'function secondsNeeded() external view returns (uint256)',
  ]) as Abi,
} as const

const MEMESWAP_HEADER = 'MemeSwap Token Detected'
const MEMESWAP_MESSAGE =
  'Memeswap uses temporary proprietary logic to protect new tokens from snipers by bundling the supply. This gradually eases, but early trades may fail if too large. Users can track protection range on Memeswap.'

export const useMemeSwapNotification = () => {
  const { toast } = useToast()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const { data } = useReadContracts({
    contracts: [
      {
        address: fromToken.address,
        ...MEMESWAP_FUNCTION_ABI,
        functionName: 'secondsNeeded',
      },
      {
        address: toToken.address,
        ...MEMESWAP_FUNCTION_ABI,
        functionName: 'secondsNeeded',
      },
    ],
  })
  const [currentMemeSwapToast, setCurrentMemeSwapToast] = useState<
    ToastObj | undefined
  >(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!data) return

    if (
      (data[0].status === 'success' || data[1].status === 'success') &&
      !currentMemeSwapToast
    ) {
      const curToast = toast({
        description: Toast({
          headerMessage: MEMESWAP_HEADER,
          text: MEMESWAP_MESSAGE,
          type: 'tokenNotification',
          startImg: '/memeswap-w.png',
          startImgHeight: 118,
          startImgWidth: 93,
        }),
        duration: MAX_SUCCESS_TOAST_DURATION,
      })

      setCurrentMemeSwapToast(curToast)
    }

    if (
      currentMemeSwapToast &&
      data[0].status !== 'success' &&
      data[1].status !== 'success'
    ) {
      currentMemeSwapToast.dismiss()
      setCurrentMemeSwapToast(undefined)
    }
  }, [data])
}
