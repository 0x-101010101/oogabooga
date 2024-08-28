import { Address, erc20Abi } from "viem";
import { Token } from "@/lib/types";
import { useAccount, useReadContract } from "wagmi";
import { useObWriteContract } from "@/hooks/use-ob-write-contract";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";
import { useMemo } from "react";

type UseAllowanceParams = {
  token: Token;
  amount: bigint;
  contractAddress?: Address;
};

export const useAllowance = ({
  token,
  amount,
  contractAddress,
}: UseAllowanceParams) => {
  const { address } = useAccount();

  const {
    data: allowanceData,
    refetch,
    error: readAllowanceError,
  } = useReadContract({
    address: token.address,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, contractAddress!],
    query: {
      enabled: !token.isNative && !!address && !!contractAddress,
    },
  });

  const errors = useMemo(
    () => getErrorArray(readAllowanceError),
    [readAllowanceError]
  );
  useToastMessages({ type: "apiError", errors });

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: refetch,
    successMessage: "Approval successful!",
  });

  const requestAllowance = () => {
    writeContract({
      address: token.address,
      abi: erc20Abi,
      functionName: "approve",
      // uint256 max value - 1
      args: [
        contractAddress ?? "0x",
        BigInt(
          "115792089237316195423570985008687907853269984665640564039457584007913129639934"
        ),
      ],
    });
  };

  const isSufficientAllowance =
    token.isNative || (allowanceData ?? Number.MAX_SAFE_INTEGER) >= amount;

  return { isSufficientAllowance, requestAllowance, isPending, error };
};
