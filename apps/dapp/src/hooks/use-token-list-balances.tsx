import { PriceData, Token } from "@/lib/types";
import { useAccount } from "wagmi";
import { useOBStore } from "@/store/store";
import { useState } from "react";
import { erc20Abi } from "viem";
import { useQuery } from "@tanstack/react-query";
import { getTokenPrices } from "@/api/ob-api/ob-api";
import { formatPriceData, getNonNativeTokenAddress } from "@/lib/utils";
import { config } from "@/components/providers/providers";
import { getBalance, readContracts } from "@wagmi/core";
import { DEFAULT_BALANCE_DATA, DEFAULT_CHAIN_ID } from "@/lib/constants";
import { logger } from "@/lib/pino";

export const useTokenListBalances = () => {
  const { address } = useAccount();

  const tokenList = useOBStore.use.tokenList();
  const setTokenList = useOBStore.use.setTokenList();

  const [isFetching, setIsFetching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // fetch available USD prices for tokens
  const {
    isFetching: isUSDPriceFetching,
    refetch: fetchTokenPrices,
    isLoading: isUSDPriceLoading,
  } = useQuery({
    queryKey: ["getTokenPrices"],
    queryFn: () => getTokenPrices(DEFAULT_CHAIN_ID),
    enabled: false,
  });

  const fetchTokenListBalances = async (tokens?: (Token & PriceData)[]) => {
    setIsFetching(true);
    if (!isLoaded) {
      setIsLoading(true);
      setIsLoaded(true);
    }
    const listOfTokensToUpdate = tokens || tokenList;
    if (!listOfTokensToUpdate.length || !address) {
      setIsFetching(false);
      setIsLoading(false);
      return;
    }

    const tokenPrices = await fetchTokenPrices();

    const nonNativeTokensFromList = listOfTokensToUpdate.filter(
      (token) => !token.isNative
    );

    //START if we have native token in list => update it's balance separately
    const nativeTokenFromList = listOfTokensToUpdate.find(
      (token) => token.isNative
    );

    let currentNativeToken: Token & PriceData = {
      ...nativeTokenFromList!,
      ...DEFAULT_BALANCE_DATA,
    };

    try {
      if (nativeTokenFromList) {
        const nativeTokenBalance = await getBalance(config, {
          address,
        });
        const nativeTokenPriceData = formatPriceData(
          nativeTokenBalance?.value,
          nativeTokenBalance?.decimals,
          tokenPrices?.data,
          getNonNativeTokenAddress(nativeTokenFromList)
        );

        currentNativeToken = {
          ...nativeTokenFromList,
          ...nativeTokenPriceData,
        };
      }

      //END if we have native token in list => update it's balance separately

      //START update non-native tokens balances
      const contracts = nonNativeTokensFromList.map((token) => ({
        address: token.address,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [address],
      }));

      const nonNativeTokenBalances = await readContracts(config, {
        contracts,
      });

      const updatedNonNativeTokenList = nonNativeTokensFromList.map(
        (token, i) => ({
          ...token,
          ...formatPriceData(
            nonNativeTokenBalances?.[i]?.result,
            token.decimals,
            tokenPrices?.data,
            token.address
          ),
        })
      );

      setTokenList(
        [
          ...(nativeTokenFromList ? [currentNativeToken] : []),
          ...updatedNonNativeTokenList,
        ].sort((a, b) => (b.usdBalance ?? 0) - (a.usdBalance ?? 0))
      );
    } catch (e) {
      logger.error("Error fetching token balances", e);
      setIsFetching(false);
      setIsLoading(false);
    }
    //END update non-native tokens balances
    setIsFetching(false);
    setIsLoading(false);
  };

  return {
    fetchTokenListBalances,
    isFetching: isFetching || isUSDPriceFetching,
    isLoading: isLoading || isUSDPriceLoading,
  };
};
