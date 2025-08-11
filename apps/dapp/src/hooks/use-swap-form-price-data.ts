import { useMemo } from 'react'
import { useObConfig } from '@/hooks/use-ob-config'
import { useTokenUsdPrices } from '@/hooks/use-token-usd-prices'
import { getConversionRates } from '@/lib/utils'
import { useOBStore } from '@/store/store'
import { useTokenBalance } from './use-token-balance'

type UseSwapFormPriceDataProps = {
  swapPrice?: number
}

export const useSwapFormPriceData = ({
  swapPrice,
}: UseSwapFormPriceDataProps) => {
  const fromToken = useOBStore.use.fromToken()
  const toToken = useOBStore.use.toToken()
  const { chainId } = useObConfig()

  const { prices: usdPrices } = useTokenUsdPrices([fromToken, toToken])
  const [fromTokenUsdPrice, toTokenUsdPrice] = [usdPrices?.[0], usdPrices?.[1]]

  const { data: fromTokenBalance } = useTokenBalance({
    token: fromToken,
    enabled: !!chainId,
  })
  const { data: toTokenBalance } = useTokenBalance({
    token: toToken,
    enabled: !!chainId,
  })

  const [fromTokenConversionRate, toTokenConversionRate] = useMemo(() => {
    if (!swapPrice) return [undefined, undefined]

    return getConversionRates(
      swapPrice ?? 0,
      fromToken.decimals,
      toToken.decimals,
    )
  }, [fromToken.decimals, toToken.decimals, swapPrice])

  return {
    fromTokenUsdPrice,
    toTokenUsdPrice,
    fromTokenBalance,
    toTokenBalance,
    fromTokenConversionRate,
    toTokenConversionRate,
  }
}
