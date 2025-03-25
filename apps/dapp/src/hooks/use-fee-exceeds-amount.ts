import { BERA_EPSILON } from '@/lib/constants'
import { formatBigIntTokenAmount, roundAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useEffect, useMemo, useState } from 'react'
import type { GetBalanceData } from 'wagmi/query'
import { useSwapFormContext } from './use-swap-form-context'

type UseFeeExceedsAmountParams = {
  tokenBalance: GetBalanceData | undefined
}

export const useFeeExceedsAmount = ({
  tokenBalance,
}: UseFeeExceedsAmountParams) => {
  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const fromToken = useOBStore.use.fromToken()

  const [isFirstFromTokenBalance, setIsFirstFromTokenBalance] = useState(true)

  const isFeesExceedAmountError = useMemo(() => {
    if (
      !tokenBalance ||
      !fromTokenAmount ||
      fromTokenAmount === '' ||
      fromTokenAmount === '0'
    )
      return false

    const balance = formatBigIntTokenAmount(
      tokenBalance.value,
      tokenBalance.decimals,
    )

    return (
      fromToken.isNative &&
      roundAmount(Number(fromTokenAmount) + BERA_EPSILON) >
        roundAmount(balance) &&
      !(Number(fromTokenAmount) > Number(balance))
    )
  }, [fromTokenAmount, tokenBalance, fromToken.isNative])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!isFirstFromTokenBalance) {
      if (!tokenBalance) {
        setIsFirstFromTokenBalance(true)
      }
      return
    }

    if (tokenBalance && fromToken.isNative) {
      const beraBalance = Number(
        formatBigIntTokenAmount(tokenBalance.value, tokenBalance.decimals),
      )

      const decreasedBeraBalance = roundAmount(
        beraBalance - BERA_EPSILON - 10 ** -6,
        6,
      )
      if (decreasedBeraBalance <= 1 && decreasedBeraBalance > 0) {
        swapForm.setValue(
          'fromTokenStyledAmount',
          decreasedBeraBalance.toString(),
        )
      }
      setIsFirstFromTokenBalance(false)
    }
  }, [tokenBalance])

  return { isFeesExceedAmountError }
}
