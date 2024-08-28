import {
  useEstimateFeesPerGas,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { useEffect, useMemo } from "react";
import { useTransactionToast } from "@/hooks/use-transaction-toast";
import { CONFIG } from "@/config/env";

type useObWriteContractProps = {
  onSuccess?: () => void;
  successMessage?: string;
};

export const useObWriteContract = ({
  onSuccess,
  successMessage,
}: useObWriteContractProps) => {
  const {
    data: hash,
    writeContract: writeContract,
    isPending: isWriteContractPending,
    error: writeContractError,
  } = useWriteContract();

  const { data: priorityFees } = useEstimateFeesPerGas();

  const writeContractWithPriority: typeof writeContract = (vars, options) => {
    return writeContract(
      {
        ...vars,
        maxPriorityFeePerGas: priorityFees
          ? (priorityFees.maxPriorityFeePerGas * 15n) / 10n
          : undefined,
        maxFeePerGas: priorityFees
          ? (priorityFees.maxFeePerGas * 15n) / 10n
          : undefined,
      },
      options
    );
  };

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: waitForReceiptError,
  } = useWaitForTransactionReceipt({
    hash,
  });

  const isPending = useMemo(
    () => isWriteContractPending || isConfirming,
    [isWriteContractPending, isConfirming]
  );

  const error = useMemo(
    () => writeContractError || waitForReceiptError,
    [waitForReceiptError, writeContractError]
  );

  useEffect(() => {
    if (isConfirmed) {
      onSuccess && onSuccess();
    }
  }, [isConfirmed, onSuccess]);

  useTransactionToast({
    isPending: isConfirming,
    error,
    hash,
    isConfirmed,
    successMessage,
  });

  return {
    writeContract: CONFIG.ENABLE_HIGH_PRIORITY_TRANSACTIONS
      ? writeContractWithPriority
      : writeContract,
    isPending,
    error,
  };
};
