import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { useOBStore } from "@/store/store";
import { useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import useDebouncedValue from "@/hooks/use-debounced-value";
import { GetTradeDataParams } from "@/api/ob-api/types";
import { DEFAULT_CHAIN_ID } from "@/lib/constants";
import { parseUnits } from "viem";
import { useQuery } from "@tanstack/react-query";
import { getTradeData } from "@/api/ob-api/ob-api";
import { ROUTE_UNDEFINED_MESSAGE } from "@/components/token-route/constant";
import { useOBPersistedStore } from "@/store/persisted-store";

const TRADE_DATA_POLLING_INTERVAL = 3000;

export const useFetchTradeData = () => {
  const swapForm = useSwapFormContext();

  const [isParamsChangedFetching, setIsParamsChangedFetching] = useState(false);

  const { address } = useAccount();

  const fromToken = useOBStore.use.fromToken();
  const toToken = useOBStore.use.toToken();

  const liquidityProviders =
    useOBPersistedStore.use.selectedLiquidityProviders();
  const allLiquidityProviders = useOBPersistedStore.use.liquidityProviders();
  const slippage = swapForm.watch("slippage");
  const fromTokenAmount = swapForm.watch("fromTokenAmount");
  const fromTokenAddress = fromToken.address;
  const toTokenAddress = toToken.address;

  const debouncedFromTokenAmount = useDebouncedValue(fromTokenAmount);
  const debouncedSlippage = useDebouncedValue(slippage);
  const debouncedLiquidityProviders = useDebouncedValue(liquidityProviders);

  const params: GetTradeDataParams = useMemo(
    () => ({
      tokenIn: fromTokenAddress,
      tokenOut: toTokenAddress,
      chainId: DEFAULT_CHAIN_ID,
      amount: String(
        parseUnits(debouncedFromTokenAmount ?? "0", fromToken.decimals)
      ),
      slippage: String(debouncedSlippage / 100),
      to: address,
      liquidityProviders:
        debouncedLiquidityProviders.length === allLiquidityProviders.length
          ? undefined
          : debouncedLiquidityProviders,
    }),
    [
      fromTokenAddress,
      toTokenAddress,
      debouncedFromTokenAmount,
      fromToken.decimals,
      debouncedSlippage,
      address,
      debouncedLiquidityProviders,
      allLiquidityProviders.length,
    ]
  );

  useEffect(() => {
    if (params.amount !== "0" && data?.status !== ROUTE_UNDEFINED_MESSAGE) {
      setIsParamsChangedFetching(true);
    }

    //true only if params changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const enabled = useMemo(
    () => !!Number(debouncedFromTokenAmount) && !!debouncedSlippage,
    [debouncedFromTokenAmount, debouncedSlippage]
  );

  const { isFetching, error, data, isLoading } = useQuery({
    queryKey: ["TradeDataQueryKey"],
    queryFn: () => getTradeData({ ...params }),
    enabled,
    refetchInterval: TRADE_DATA_POLLING_INTERVAL,
  });

  useEffect(() => {
    setIsParamsChangedFetching(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return {
    data: data?.status === ROUTE_UNDEFINED_MESSAGE ? undefined : data,
    isFetching,
    isLoading,
    isParamsChangedFetching,
    error,
  };
};
