import { useObWriteContract } from "@/hooks/use-ob-write-contract";
import { SOOGA_ABI } from "@/lib/abi/sOoga-abi";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOBStore } from "@/store/store";
import { useObSound } from "@/hooks/use-ob-sound";
import { CONFIG } from "@/config/env";

type UseOogaStakeParams = {
  onSuccess?: () => void;
};

export const useOogaStake = ({ onSuccess }: UseOogaStakeParams) => {
  const queryClient = useQueryClient();

  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { playOogaBooga } = useObSound();

  const onStakingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["balance"] });

    onSuccess && onSuccess();

    setConfettiVisible(true);
    playOogaBooga();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient]);

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onStakingSuccess,
    successMessage: "Staking success!",
  });

  const stake = (amount: bigint) => {
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS,
      abi: SOOGA_ABI,
      functionName: "convert",
      args: [amount ?? 0n],
    });
  };

  return { stake, isPending, error };
};
