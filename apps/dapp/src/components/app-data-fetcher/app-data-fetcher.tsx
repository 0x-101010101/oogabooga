import { useFetchLiquidityProviders } from '@/hooks/use-fetch-liquidity-providers'
import { useFetchTokenList } from '@/hooks/use-fetch-token-list'
import React, { type ReactNode } from 'react'

const AppDataFetcher = ({
  children,
}: Readonly<{
  children: ReactNode
}>) => {
  useFetchTokenList()
  useFetchLiquidityProviders()

  return <>{children}</>
}

export default AppDataFetcher
