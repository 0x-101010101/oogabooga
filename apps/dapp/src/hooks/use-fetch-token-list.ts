import { getTokenList } from "@/api/ob-api/ob-api";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { DEFAULT_BALANCE_DATA, DEFAULT_CHAIN_ID } from "@/lib/constants";
import { PriceData, Token } from "@/lib/types";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { useOBStore } from "@/store/store";

type useTokenListResult = {
  tokens: (Token & PriceData)[];
  isFetching: boolean;
  errors: Error[] | null;
};

export const useFetchTokenList = (): useTokenListResult => {
  const setTokenList = useOBStore.use.setTokenList();

  const {
    data: fetchedTokens,
    isFetching,
    error: getTokenListError,
  } = useQuery({
    queryKey: ["getTokenList"],
    queryFn: () => getTokenList(DEFAULT_CHAIN_ID),
  });

  // filter duplicates
  const tokens = useMemo(
    () =>
      (fetchedTokens || [])
        .filter(
          (token, index, self) =>
            self.findIndex(
              (t) => t.id === token.id && t.address === token.address
            ) === index
        )
        .map((token) => ({ ...token, ...DEFAULT_BALANCE_DATA })),
    [fetchedTokens]
  );

  // set final tokens list to store
  useEffect(() => {
    setTokenList(tokens);
  }, [tokens, setTokenList]);
  // set final tokens list to store end

  const errors = useMemo(
    () => (getTokenListError === null ? [] : [getTokenListError]),
    [getTokenListError]
  );

  useToastMessages({
    type: "apiError",
    errors: errors,
  });

  return {
    tokens,
    isFetching,
    errors,
  };
};
