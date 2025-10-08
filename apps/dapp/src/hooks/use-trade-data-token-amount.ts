import { useMemo } from 'react'
import { parseUnits } from 'viem'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { useOBStore } from '@/store/store'

export const useTradeDataTokenAmount = (tokenAmount: string | undefined) => {
  const fromToken = useOBStore.use.fromToken()
  const sliderValue = useOBStore.use.sliderValue()

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
  })

  const isMaxValue = useMemo(() => sliderValue[0] === 100, [sliderValue])

  const tradeDataTokenAmount = useMemo(
    () =>
      String(
        isMaxValue && fromTokenBalance?.value && !fromToken.isNative
          ? fromTokenBalance?.value
          : parseUnits(tokenAmount ?? '0', fromToken.decimals),
      ),
    [
      tokenAmount,
      fromToken.decimals,
      isMaxValue,
      fromTokenBalance?.value,
      fromToken.isNative,
    ],
  )

  return tradeDataTokenAmount
}
