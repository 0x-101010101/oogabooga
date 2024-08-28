import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import StakeFormFields from "@/app/stake/stake-form/stake-form-fields";
import { formatUnits, parseUnits } from "viem";
import { OOGA_TOKEN_DETAILS, STAKED_OOGA_TOKEN_DETAILS } from "@/lib/constants";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useAllowance } from "@/hooks/use-allowance";
import useDebouncedValue from "@/hooks/use-debounced-value";
import { useApproveSoogaUsage } from "@/app/stake/hooks/use-approve-sooga-usage";
import { useSoogaAllocation } from "@/app/stake/hooks/use-sooga-allocation";
import { CONFIG } from "@/config/env";
import Stepper from "@/components/stepper/stepper";
import {
  ALLOCATE_PROCESS_STEPS,
  DEALLOCATE_PROCESS_STEPS,
} from "@/app/stake/constant";

type AllocateOogaFormContentProps = {
  setIsSuccessfulTransaction: (value: boolean) => void;
  type: "allocate" | "unAllocate";
};

const AllocateOogaForm = ({
  setIsSuccessfulTransaction,
  type,
}: AllocateOogaFormContentProps) => {
  const stakeForm = useStakeFormContext();
  const tokenAmount = stakeForm.watch("stakedTokenAmount");

  const [activeProcessStep, setActiveProcessStep] = useState(0);

  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  });

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500);

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS.decimals),
    [debouncedTokenAmount]
  );

  const {
    isSufficientAllowance,
    requestAllowance,
    isPending: isPendingAllowance,
  } = useAllowance({
    token: STAKED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: CONFIG.SOOGA_TOKEN_ADDRESS,
  });

  const {
    isSufficientUsageAllowance,
    approveUsage,
    isPending: isUsageAllowancePending,
  } = useApproveSoogaUsage({});

  const {
    allocate,
    isPending: isAllocationPending,
    allocationData,
  } = useSoogaAllocation({
    isAllocation: type === "allocate",
    onSuccess: () => setIsSuccessfulTransaction(true),
  });

  const isLoading = useMemo(
    () => isAllocationPending || isPendingAllowance || isUsageAllowancePending,
    [isAllocationPending, isPendingAllowance, isUsageAllowancePending]
  );

  const isTokenAmountDirty =
    !!stakeForm.formState.dirtyFields?.styledStakedTokenAmount;

  const stakeButtonText = useMemo(() => {
    if (type === "allocate") {
      if (!isSufficientAllowance || !isTokenAmountDirty) return "Approve token";

      if (!isSufficientUsageAllowance) return "Approve allocation";

      return "Allocate";
    } else if (type === "unAllocate") {
      return "Deallocate";
    }
  }, [
    isSufficientAllowance,
    isSufficientUsageAllowance,
    type,
    isTokenAmountDirty,
  ]);

  const debouncedStakeButtonText = useDebouncedValue(stakeButtonText, 700);

  useEffect(() => {
    if (type === "unAllocate") return;

    if (debouncedStakeButtonText === "Approve token") setActiveProcessStep(0);

    if (debouncedStakeButtonText === "Approve allocation")
      setActiveProcessStep(1);

    if (debouncedStakeButtonText === "Allocate") setActiveProcessStep(2);
  }, [debouncedStakeButtonText, type]);

  const onAllocationSubmit = () => {
    if (type === "allocate") {
      if (!isSufficientAllowance) {
        requestAllowance();
        return;
      }

      if (!isSufficientUsageAllowance) {
        approveUsage(bigIntTokenAmount);
        return;
      }

      allocate(bigIntTokenAmount);
    } else if (type === "unAllocate") {
      allocate(bigIntTokenAmount);
    }
  };

  const isAllocationButtonDisabled = useMemo(
    () =>
      tokenAmount === "0" ||
      tokenAmount === "" ||
      Number(tokenAmount) >
        Number(
          type === "allocate"
            ? formatUnits(
                sOogaBalance?.value ?? 0n,
                STAKED_OOGA_TOKEN_DETAILS.decimals
              )
            : formatUnits(
                allocationData ?? 0n,
                STAKED_OOGA_TOKEN_DETAILS.decimals
              )
        ),
    [tokenAmount, allocationData, type, sOogaBalance]
  );

  return (
    <div className="flex flex-col pt-5">
      <div>
        <p className="font-semibold text-[15px] pb-6">
          {type === "allocate"
            ? "Allocate your sOOGA in order to earn rewards"
            : "Deallocate sOOGA "}
        </p>
        <StakeFormFields
          type={type}
          allocatedBalance={formatUnits(
            allocationData ?? 0n,
            STAKED_OOGA_TOKEN_DETAILS.decimals
          )}
        />
      </div>

      {type === "allocate" && (
        <Stepper
          steps={
            type === "allocate"
              ? ALLOCATE_PROCESS_STEPS
              : DEALLOCATE_PROCESS_STEPS
          }
          activeStep={activeProcessStep}
        />
      )}

      <Button
        className="w-full mt-4 mb-4"
        disabled={isAllocationButtonDisabled}
        onClick={onAllocationSubmit}
        isLoading={isLoading}
      >
        {debouncedStakeButtonText}
      </Button>
    </div>
  );
};

export default AllocateOogaForm;
