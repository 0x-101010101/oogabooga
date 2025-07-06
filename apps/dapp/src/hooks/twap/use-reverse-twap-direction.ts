import { useCallback } from 'react'
import { useOBStore } from '@/store/store'

export type useReverseTwapDirectionResult = {
  reverseTwapDirection: () => void
}

export const useReverseTwapSwapDirection =
  (): useReverseTwapDirectionResult => {
    const fromToken = useOBStore.use.fromToken()
    const toToken = useOBStore.use.toToken()
    const setFromToken = useOBStore.use.setFromToken()
    const setToToken = useOBStore.use.setToToken()

    const reverseTwapDirection = useCallback(() => {
      const buffer = fromToken
      setFromToken(toToken)
      setToToken(buffer)
    }, [setFromToken, setToToken, fromToken, toToken])

    return { reverseTwapDirection }
  }
