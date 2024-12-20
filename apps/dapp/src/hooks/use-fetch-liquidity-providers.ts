import { getLiquidityProvidersList } from '@/api/ob-api/ob-api'
import type { LiquidityProvider } from '@/api/ob-api/types'
import { DEFAULT_CHAIN_ID } from '@/config/env'
import { useObConfig } from '@/hooks/use-ob-config'
import { useOBPersistedStore } from '@/store/persisted-store'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

export const useFetchLiquidityProviders = () => {
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const setLiquidityProviders = useOBPersistedStore.use.setLiquidityProviders()
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders()

  const { chainId } = useObConfig()
  const { data, error, isFetching } = useQuery({
    queryKey: ['liquidity-providers', chainId],
    queryFn: () => getLiquidityProvidersList(chainId ?? DEFAULT_CHAIN_ID),
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (data) {
      const newLiquidityProviders = data.filter(
        (provider: LiquidityProvider) => !liquidityProviders.includes(provider),
      )

      const updatedSelectedLiquidityProviders =
        selectedLiquidityProviders.filter((provider: LiquidityProvider) =>
          data.includes(provider),
        )

      setLiquidityProviders([...data])
      // once user add liq providers first time, we should select all them by default, once we add new liq providers we adding it to the selected ones
      setSelectedLiquidityProviders([
        ...updatedSelectedLiquidityProviders,
        ...newLiquidityProviders,
      ])
    }
  }, [data])

  return { data, error, isFetching }
}
