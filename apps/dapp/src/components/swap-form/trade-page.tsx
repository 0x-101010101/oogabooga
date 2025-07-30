'use client'

import SwapFormWrapper from '@/components/swap-form/swap-form-wrapper'
import { useTokenNotifications } from '@/hooks/token-notifications/use-token-notifications'
import { useFetchLiquidityProviders } from '@/hooks/use-fetch-liquidity-providers'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'

const TradePage = () => {
  useFetchLiquidityProviders()
  useFetchTokenList({})
  useTokenNotifications()

  return <SwapFormWrapper />
}

export default TradePage
