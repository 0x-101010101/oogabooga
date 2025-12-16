import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { getLiquidityProvidersList } from '@/api/ob-api/ob-api'
import { isProviderInList, type LiquidityProvider } from '@/api/ob-api/types'
import { useObConfig } from '@/hooks/use-ob-config'
import { useOBPersistedStore } from '@/store/persisted-store'

export const useFetchLiquidityProviders = () => {
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders()
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders()
  const setLiquidityProviders = useOBPersistedStore.use.setLiquidityProviders()
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders()

  const { chainIdKey } = useObConfig()
  const { data, error, isFetching } = useQuery({
    queryKey: ['liquidity-providers', chainIdKey],
    queryFn: () => getLiquidityProvidersList(chainIdKey),
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: ok
  useEffect(() => {
    if (data) {
      const newLiquidityProviders = data.filter(
        (provider: LiquidityProvider) =>
          !isProviderInList(liquidityProviders, provider),
      )

      const updatedSelectedLiquidityProviders =
        selectedLiquidityProviders.filter((provider: LiquidityProvider) =>
          (data as LiquidityProvider[]).includes(provider),
        )

      setLiquidityProviders(Object.assign([], data))
      // once user add liq providers first time, we should select all them by default, once we add new liq providers we adding it to the selected ones
      setSelectedLiquidityProviders(
        Object.assign(
          [],
          updatedSelectedLiquidityProviders.concat(newLiquidityProviders),
        ),
      )
    }
  }, [data])

  return { data, error, isFetching }
}
