import { useObWriteContract } from "@/hooks/use-ob-write-contract";
import { SOOGA_ABI } from "@/lib/abi/sOoga-abi";
import { Address } from "viem";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import { useOBStore } from "@/store/store";
import { useObSound } from "@/hooks/use-ob-sound";
import { CONFIG } from "@/config/env";

type UseRedeemParams = {
  onSuccess?: () => void;
};

export const useSoogaUnstake = ({ onSuccess }: UseRedeemParams) => {
  const stakeForm = useStakeFormContext();
  const duration = stakeForm.watch("duration");

  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { playOogaBooga } = useObSound();

  const queryClient = useQueryClient();

  const onUnstakingSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["balance"] });

    onSuccess && onSuccess();
    setConfettiVisible(true);
    playOogaBooga();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient]);

  const { writeContract, isPending, error } = useObWriteContract({
    successMessage: "Cooldown process initiated!",
    onSuccess: onUnstakingSuccess,
  });

  const unStake = (amount: bigint, duration: number) => {
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS as Address,
      abi: SOOGA_ABI,
      functionName: "redeem",
      args: [amount, BigInt(duration)],
    });
  };

  return { unStake, isPending, error };
};
