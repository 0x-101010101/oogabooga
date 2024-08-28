import { TradeData } from "@/api/ob-api/types";
import { useObSendTransaction } from "@/hooks/use-ob-send-transaction";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useOBStore } from "@/store/store";
import { useObSound } from "@/hooks/use-ob-sound";

type UseSwapProps = {
  tradeData?: TradeData;
};

export const useSwapTransaction = ({ tradeData }: UseSwapProps) => {
  const queryClient = useQueryClient();
  const setConfettiVisible = useOBStore.use.setConfettiVisible();
  const { playOogaBooga } = useObSound();

  const onSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["balance"] });
    queryClient.invalidateQueries({ queryKey: ["TradeDataQueryKey"] });
    queryClient.invalidateQueries({ queryKey: ["simulateContract"] });
    setConfettiVisible(true);
    playOogaBooga();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, playOogaBooga]);

  const { sendTransaction, isPending, error } = useObSendTransaction({
    onSuccess,
    isSwapTransaction: true,
  });

  const swap = () => {
    sendTransaction(
      {
        to: tradeData?.routerAddr,
        data: tradeData?.routerArgs?.txdata,
        value: tradeData?.routerArgs?.value ?? 0n,
      },
      tradeData?.competitors,
      {}
    );
  };

  return {
    swap,
    isPending,
    error,
  };
};
