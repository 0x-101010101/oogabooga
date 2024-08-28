import { useAccount, useReadContract } from "wagmi";
import { useObWriteContract } from "@/hooks/use-ob-write-contract";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { getErrorArray } from "@/lib/utils";
import { useCallback, useMemo } from "react";
import { Address, erc20Abi } from "viem";
import { SOOGA_ABI } from "@/lib/abi/sOoga-abi";
import { useQueryClient } from "@tanstack/react-query";
import { useOBStore } from "@/store/store";
import { useObSound } from "@/hooks/use-ob-sound";
import { CONFIG } from "@/config/env";

type useFinalizeRedeemParams = {
  onSuccess?: () => void;
};

export const useFinalizeRedeem = ({ onSuccess }: useFinalizeRedeemParams) => {
  const { address } = useAccount();

  const queryClient = useQueryClient();

  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { playOogaBooga } = useObSound();

  const onClaimSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["balance"] });
    onSuccess && onSuccess();
    setConfettiVisible(true);
    playOogaBooga();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient]);

  const {
    data: oogaBalance,
    refetch: refetchOogaBalance,
    error: readOogaBalanceError,
  } = useReadContract({
    address: CONFIG.OOGA_TOKEN_ADDRESS,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address!],
  });

  const errors = useMemo(
    () => getErrorArray(readOogaBalanceError),
    [readOogaBalanceError]
  );
  useToastMessages({ type: "apiError", errors });

  const { writeContract, isPending, error } = useObWriteContract({
    onSuccess: onClaimSuccess,
    successMessage: "Claim success!",
  });

  const claim = (index: number) => {
    writeContract({
      address: CONFIG.SOOGA_TOKEN_ADDRESS as Address,
      abi: SOOGA_ABI,
      functionName: "finalizeRedeem",
      args: [BigInt(index)],
    });
  };

  return { oogaBalance, claim, isPending, error };
};
