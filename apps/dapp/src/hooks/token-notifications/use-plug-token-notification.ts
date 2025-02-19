import Toast from '@/components/toast/toast'
import { useToast } from '@/components/ui/use-toast'
import { usePlugSound } from '@/hooks/use-plug-sound'
import { MAX_SUCCESS_TOAST_DURATION } from '@/lib/constants'
import type { ToastObj } from '@/lib/types'
import { isEqualAddress } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useState } from 'react'
import type { Address } from 'viem'

const PLUG_TOKEN_ADDRESS =
  '0x231A6BD8eB88Cfa42776B7Ac575CeCAf82bf1E21' as Address
const PLUG_TOKEN_HEADER = 'PLUG Token Detected'
const PLUG_TOKEN_MESSAGE =
  "PLUG's intrinsic buy/sell tax may impact execution. Slippage guard and minimum output may need to be adjusted above the tax percentage for the transaction to go through."

export const usePlugTokenNotification = () => {
  const { toast } = useToast()
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const { playPlugSound, stopPlugSound } = usePlugSound()
  const [currentPlugToast, setCurrentPlugToast] = useState<
    ToastObj | undefined
  >(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (
      isEqualAddress(fromToken.address, PLUG_TOKEN_ADDRESS) ||
      isEqualAddress(toToken.address, PLUG_TOKEN_ADDRESS)
    ) {
      if (currentPlugToast) return

      playPlugSound()
      const curToast = toast({
        description: Toast({
          headerMessage: PLUG_TOKEN_HEADER,
          text: PLUG_TOKEN_MESSAGE,
          type: 'tokenNotification',
          startImg: '/animations/plug-logo.gif',
          startImgHeight: 95,
          startImgWidth: 65,
          startImgSpacing: 10,
        }),
        duration: MAX_SUCCESS_TOAST_DURATION,
      })

      setCurrentPlugToast(curToast)
    } else {
      if (currentPlugToast) {
        stopPlugSound()
        currentPlugToast.dismiss()
        setCurrentPlugToast(undefined)
      }
    }
  }, [fromToken.address, toToken.address])
}
