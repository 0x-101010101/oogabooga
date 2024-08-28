import { useQuery } from "@tanstack/react-query";
import { getLiquidityProvidersList } from "@/api/ob-api/ob-api";
import { useOBPersistedStore } from "@/store/persisted-store";
import { useEffect } from "react";

export const useFetchLiquidityProviders = () => {
  const selectedLiquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders();
  const liquidityProviders = useOBPersistedStore.use.liquidityProviders();
  const setLiquidityProviders = useOBPersistedStore.use.setLiquidityProviders();
  const setSelectedLiquidityProviders =
    useOBPersistedStore.use.setSelectedLiquidityProviders();

  const { data, error, isFetching } = useQuery({
    queryKey: ["liquidity-providers"],
    queryFn: getLiquidityProvidersList,
  });

  useEffect(() => {
    if (data) {
      const newLiquidityProviders = data.filter(
        (provider: string) => !liquidityProviders.includes(provider)
      );

      setLiquidityProviders([...data]);
      // once user add liq providers first time, we should select all them by default, once we add new liq providers we adding it to the selected ones
      setSelectedLiquidityProviders([
        ...selectedLiquidityProviders,
        ...newLiquidityProviders,
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return { data, error, isFetching };
};
