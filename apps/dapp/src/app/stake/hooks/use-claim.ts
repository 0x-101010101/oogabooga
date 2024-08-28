import { useAccount, useReadContract } from "wagmi";
import { useObWriteContract } from "@/hooks/use-ob-write-contract";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";
import { useCallback, useMemo } from "react";
import { erc20Abi } from "viem";
import { OOGA_REWARDS_ABI } from "@/lib/abi/ooga-rewards-abi";
import { CONFIG } from "@/config/env";
import { useQueryClient } from "@tanstack/react-query";
import { useOBStore } from "@/store/store";
import { useObSound } from "@/hooks/use-ob-sound";

export const useClaim = () => {
  const { address } = useAccount();
  const queryClient = useQueryClient();

  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { playOogaBooga } = useObSound();

  const {
    data: oogaBalance,
    refetch: refetchOogaBalance,
    error: readOogaBalanceError,
  } = useReadContract({
    address: CONFIG.OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address!],
    query: {
      enabled: !!address,
    },
  });

  const onClaimSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["balance"] });
    refetchOogaBalance();

    setConfettiVisible(true);
    playOogaBooga();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient]);

  const errors = useMemo(
    () => getErrorArray(readOogaBalanceError),
    [readOogaBalanceError]
  );
  useToastMessages({ type: "apiError", errors });

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onClaimSuccess,
    successMessage: "Claim success!",
  });

  const claim = () => {
    writeContract({
      address: CONFIG.OOGA_REWARDS_ADDRESS,
      abi: OOGA_REWARDS_ABI,
      functionName: "harvestRewards",
      args: [CONFIG.OOGA_TOKEN_ADDRESS],
    });
  };

  return { oogaBalance, claim, isPending, error };
};
