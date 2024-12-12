import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { BERA_EPSILON } from '@/lib/constants'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useMemo } from 'react'
import { useSwapFormContext } from './use-swap-form-context'

export const useFeeExceedsAmount = () => {
  const swapForm = useSwapFormContext()
  const fromTokenAmount = swapForm.watch('fromTokenAmount')

  const fromToken = useOBStore.use.fromToken()

  const { chainId } = useObConfig()
  const { data } = useTokenBalance({ token: fromToken, enabled: !!chainId })

  const isFeesExceedAmountError = useMemo(() => {
    if (
      !data ||
      !fromTokenAmount ||
      fromTokenAmount === '' ||
      fromTokenAmount === '0'
    )
      return false

    const balance = formatBigIntTokenAmount(data.value, data.decimals)

    return (
      fromToken.isNative &&
      Number(fromTokenAmount) + BERA_EPSILON > Number(balance) &&
      !(Number(fromTokenAmount) > Number(balance))
    )
  }, [fromTokenAmount, data, fromToken.isNative])

  return { isFeesExceedAmountError }
}
