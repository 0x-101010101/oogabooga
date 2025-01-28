import { BERA_EPSILON } from '@/lib/constants'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'
import type { GetBalanceData } from 'wagmi/query'
import { useSwapFormContext } from './use-swap-form-context'

type UseFeeExceedsAmountParams = {
  tokenBalance: GetBalanceData | undefined
  isTradingCompetition?: boolean
}

export const useFeeExceedsAmount = ({
  tokenBalance,
  isTradingCompetition,
}: UseFeeExceedsAmountParams) => {
  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const fromToken = useOBStore.use.fromToken()

  const isFeesExceedAmountError = useMemo(() => {
    if (
      isTradingCompetition ||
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
      Number(fromTokenAmount) + BERA_EPSILON > Number(balance) &&
      !(Number(fromTokenAmount) > Number(balance))
    )
  }, [fromTokenAmount, tokenBalance, fromToken.isNative, isTradingCompetition])

  return { isFeesExceedAmountError }
}
