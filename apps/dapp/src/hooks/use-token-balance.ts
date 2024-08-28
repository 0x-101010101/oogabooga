import { useAccount, useBalance } from "wagmi";
import { Token } from "@/lib/types";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";
import { useMemo } from "react";

type useTokenBalanceParams = { token: Token };
export const useTokenBalance = ({ token }: useTokenBalanceParams) => {
  const { address } = useAccount();

  const { data, isFetching, error, isLoading } = useBalance({
    address,
    ...(token.isNative ? {} : { token: token.address }),
    query: { enabled: !!address },
  });

  const errors = useMemo(() => getErrorArray(error), [error]);
  useToastMessages({ type: "apiError", errors });

  return { data, isFetching, error, isLoading };
};
