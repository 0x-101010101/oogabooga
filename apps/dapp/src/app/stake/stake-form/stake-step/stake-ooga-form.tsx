import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import StakeFormFields from "@/app/stake/stake-form/stake-form-fields";
import { formatUnits, parseUnits } from "viem";
import {
  OOGA_TOKEN_DETAILS,
  SECOND_TO_TIME_UNIT,
  STAKED_OOGA_TOKEN_DETAILS,
} from "@/lib/constants";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useAllowance } from "@/hooks/use-allowance";
import { useOogaStake } from "@/app/stake/hooks/use-ooga-stake";
import useDebouncedValue from "@/hooks/use-debounced-value";
import UnstakingCooldownPeriodField from "@/app/stake/stake-form/stake-step/unstaking-cooldown-period-field";
import { useSoogaUnstake } from "@/app/stake/hooks/use-sooga-unstake";
import { CONFIG } from "@/config/env";
import { useVestingData } from "@/app/stake/hooks/use-vesting-data";
import Stepper from "@/components/stepper/stepper";
import {
  STAKING_PROCESS_STEPS,
  UNSTAKING_PROCESS_STEPS,
} from "@/app/stake/constant";

type StakeFormContentProps = {
  setIsSuccessfulTransaction: (value: boolean) => void;
  type: "stake" | "unstake";
};

const StakeOogaForm = ({
  setIsSuccessfulTransaction,
  type,
}: StakeFormContentProps) => {
  const stakeForm = useStakeFormContext();
  const tokenAmount = stakeForm.watch("tokenAmount");
  const durationInSeconds = stakeForm.watch("durationInSeconds");

  const { data: oogaBalance } = useTokenBalance({ token: OOGA_TOKEN_DETAILS });
  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  });
  const { minRedeemDuration, maxRedeemDuration, minRedeemRatio } =
    useVestingData();

  const [activeProcessStep, setActiveProcessStep] = useState(0);

  const isStakeButtonDisabled = useMemo(() => {
    return (
      tokenAmount === "0" ||
      tokenAmount === "" ||
      !!(
        type === "unstake" && stakeForm?.formState?.errors?.duration?.message
      ) ||
      Number(tokenAmount) >
        (type === "unstake"
          ? Number(
              formatUnits(
                sOogaBalance?.value ?? 0n,
                STAKED_OOGA_TOKEN_DETAILS.decimals
              )
            )
          : Number(
              formatUnits(oogaBalance?.value ?? 0n, OOGA_TOKEN_DETAILS.decimals)
            ))
    );
  }, [
    type,
    tokenAmount,
    oogaBalance,
    stakeForm?.formState?.errors?.duration?.message,
    sOogaBalance?.value,
  ]);

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500);

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS.decimals),
    [debouncedTokenAmount]
  );

  const {
    isSufficientAllowance: isSufficientOogaAllowance,
    requestAllowance: requestOogaAllowance,
    isPending: isPendingOogaAllowance,
  } = useAllowance({
    token: OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: CONFIG.SOOGA_TOKEN_ADDRESS,
  });

  const {
    isSufficientAllowance: isSufficientSOogaAllowance,
    requestAllowance: requestSOogaAllowance,
    isPending: isPendingSOogaAllowance,
  } = useAllowance({
    token: STAKED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: CONFIG.SOOGA_TOKEN_ADDRESS,
  });

  const { stake, isPending: isStakePending } = useOogaStake({
    onSuccess: () => setIsSuccessfulTransaction(true),
  });

  const { unStake, isPending: isUnstakePending } = useSoogaUnstake({
    onSuccess: () => setIsSuccessfulTransaction(true),
  });

  const isLoading = useMemo(
    () =>
      isStakePending ||
      isPendingOogaAllowance ||
      isPendingSOogaAllowance ||
      isUnstakePending,
    [
      isStakePending,
      isPendingSOogaAllowance,
      isPendingOogaAllowance,
      isUnstakePending,
    ]
  );

  const isTokenAmountDirty =
    !!stakeForm.formState.dirtyFields.styledTokenAmount;

  const stakeButtonText = useMemo(() => {
    if (type === "stake") {
      if (!isSufficientOogaAllowance || !isTokenAmountDirty) {
        return "Approve OOGA";
      }
      return "Stake";
    } else if (type === "unstake") {
      if (!isSufficientSOogaAllowance || !isTokenAmountDirty) {
        return "Approve sOOGA";
      }
      return "Unstake";
    }
  }, [
    isSufficientOogaAllowance,
    isSufficientSOogaAllowance,
    type,
    isTokenAmountDirty,
  ]);

  const debouncedStakeButtonText = useDebouncedValue(stakeButtonText, 1000);

  useEffect(() => {
    if (!debouncedStakeButtonText) return;

    if (debouncedStakeButtonText.includes("Approve")) {
      setActiveProcessStep(0);
    } else {
      setActiveProcessStep(1);
    }
  }, [debouncedStakeButtonText]);

  const onStakeSubmit = () => {
    if (type === "stake") {
      if (isSufficientOogaAllowance) {
        stake(bigIntTokenAmount);
      } else {
        requestOogaAllowance();
      }
    } else if (type === "unstake") {
      if (isSufficientSOogaAllowance) {
        stakeForm.trigger("duration");

        if (!stakeForm.formState.errors.duration) {
          unStake(bigIntTokenAmount, durationInSeconds);
        }
      } else {
        requestSOogaAllowance();
      }
    }
  };

  return (
    <div className="flex flex-col pt-5">
      <div>
        {type === "stake" ? (
          <p className="font-semibold text-[15px] pb-6">
            Stake OOGA in exchange for sOOGA
          </p>
        ) : (
          <p className="font-semibold text-[15px] pb-6">Unstake your sOOGA</p>
        )}
        <StakeFormFields type={type} />
      </div>

      {type !== "unstake" && (
        <div className="flex flex-row gap-2 opacity-40 bg-[#404040] p-[10px] rounded-lg mt-7">
          <Image
            src="/icons/warning.svg"
            alt="warning"
            width={20}
            height={20}
          />
          <p className="text-[13px]">
            Unstaking is subject to a cooldown. The minimum cooldown is{" "}
            <strong>
              {minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT}{" "}
              {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s{" "}
            </strong>
            and has a <strong>{minRedeemRatio}% fee</strong>, while the maximum
            cooldown is{" "}
            <strong>
              {maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT}{" "}
              {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s{" "}
            </strong>
            and bears no fee.
          </p>
        </div>
      )}

      {type === "unstake" && (
        <div className="pt-[10px]">
          <UnstakingCooldownPeriodField />
        </div>
      )}

      {type === "unstake" && stakeForm.formState.errors.duration && (
        <p className="text-red-500 text-[12px]">
          {stakeForm.formState.errors.duration.message}
        </p>
      )}

      <Stepper
        steps={
          type === "stake" ? STAKING_PROCESS_STEPS : UNSTAKING_PROCESS_STEPS
        }
        activeStep={activeProcessStep}
      />

      <Button
        className="w-full mt-4 mb-4"
        disabled={isStakeButtonDisabled}
        onClick={onStakeSubmit}
        isLoading={isLoading}
      >
        {debouncedStakeButtonText}
      </Button>
    </div>
  );
};

export default StakeOogaForm;
