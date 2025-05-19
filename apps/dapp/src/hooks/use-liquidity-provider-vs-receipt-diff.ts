import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import type { SwapReceipt } from '@/lib/types'
import { formatBigIntTokenAmount } from '@/lib/utils'
import { useMemo } from 'react'

type UseLiquidityProviderVsReceiptDiffParams = {
  swapReceipt: SwapReceipt
}

export const useLiqProviderVsReceiptPriceDiffs = ({
  swapReceipt,
}: UseLiquidityProviderVsReceiptDiffParams) => {
  const competitors = swapReceipt.competitors

  const tokens = useMemo(
    () => (swapReceipt?.toToken ? [swapReceipt?.toToken] : []),
    [swapReceipt],
  )
  const tokensPrices = useTokenUsdPrices(tokens)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const priceDiffs = useMemo(() => {
    if (!competitors || !swapReceipt?.toTokenAmount) return []

    return competitors.map((competitor) => {
      const priceDiff = formatBigIntTokenAmount(
        (swapReceipt?.toTokenAmount ?? 0n) - competitor.amountOut,
        swapReceipt?.toToken?.decimals ?? 18,
        undefined,
        undefined,
        undefined,
        2,
      )
      const usdPriceDiff = Number(priceDiff) * (tokensPrices.prices![0] ?? 0)

      return { source: competitor.source, usdPriceDiff }
    })
  }, [competitors, swapReceipt])

  return { priceDiffs }
}
