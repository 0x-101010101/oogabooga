import { useQuery } from "@tanstack/react-query";
import { getTokenPrices } from "@/api/ob-api/ob-api";
import { useMemo } from "react";
import {
  DEFAULT_CHAIN_ID,
  WRAPPED_NATIVE_TOKEN_ADDRESS,
} from "@/lib/constants";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";

export const useBeraPrice = () => {
  const { data, isFetching, error } = useQuery({
    queryKey: ["getBeraPrice"],
    queryFn: () => getTokenPrices(DEFAULT_CHAIN_ID),
  });

  const errors = useMemo(() => getErrorArray(error), [error]);
  useToastMessages({ type: "apiError", errors });

  return {
    beraPrice: useMemo(() => data?.[WRAPPED_NATIVE_TOKEN_ADDRESS], [data]),
    isFetching,
  };
};
