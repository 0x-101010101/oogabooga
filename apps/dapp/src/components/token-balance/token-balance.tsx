import React from "react";
import { Token } from "@/lib/types";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { formatBigIntTokenAmount } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

type TokenBalanceProps = {
  token: Token;
  balance?: string;
};

const TokenBalance = ({ token, balance }: TokenBalanceProps) => {
  const { data, isFetching, error } = useTokenBalance({ token });

  return (
    <div className="flex justify-end text-[12px] text-mainblack-foreground">
      {balance ? (
        <small> {balance}</small>
      ) : (
        <>
          {isFetching ? (
            <Skeleton className="h-3 w-28" />
          ) : !data || error ? null : (
            <small>
              Balance:{" "}
              {formatBigIntTokenAmount(
                data.value,
                data.decimals,
                undefined,
                true
              )}
            </small>
          )}
        </>
      )}
    </div>
  );
};

export default TokenBalance;
