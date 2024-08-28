import { useAccount, useReadContract } from "wagmi";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";
import { useMemo } from "react";
import { OOGA_REWARDS_ABI } from "@/lib/abi/ooga-rewards-abi";
import { CONFIG } from "@/config/env";

type UseAvailableRewardsAmountProps = {
  refetchInterval?: number;
};

export const useAvailableRewardsAmount = ({
  refetchInterval,
}: UseAvailableRewardsAmountProps) => {
  const { address } = useAccount();

  const {
    data: rewardsAmount,
    refetch,
    error: oogaBoogaTokenRewardsAmountError,
    isPending,
  } = useReadContract({
    address: CONFIG.OOGA_REWARDS_ADDRESS,
    abi: OOGA_REWARDS_ABI,
    functionName: "pendingRewardsAmount",
    args: [CONFIG.OOGA_TOKEN_ADDRESS, address!],
    query: {
      enabled: !!address,
      refetchInterval,
    },
  });

  const errors = useMemo(
    () => getErrorArray(oogaBoogaTokenRewardsAmountError),
    [oogaBoogaTokenRewardsAmountError]
  );
  useToastMessages({ type: "apiError", errors });

  return {
    rewardsAmount,
    isPending,
    refetch,
    errors,
  };
};
