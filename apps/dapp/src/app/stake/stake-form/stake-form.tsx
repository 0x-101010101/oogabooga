"use client";

import React, { useEffect, useState } from "react";
import ObCard from "@/components/ob-card/ob-card";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import ListTabs from "@/components/list-tabs/list-tabs";
import SuccessMessage from "@/app/stake/success-message";
import StakeOogaForm from "@/app/stake/stake-form/stake-step/stake-ooga-form";
import AllocateOogaForm from "@/app/stake/stake-form/allocate-step/allocate-ooga-form";
import { STAKE_FORM_STEPS } from "@/app/stake/constant";
import { useOBStore } from "@/store/store";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { STAKED_OOGA_TOKEN_DETAILS } from "@/lib/constants";

const StakeForm = () => {
  const stakeForm = useStakeFormContext();
  const stakeFormStep = stakeForm.watch("stakeFormStep");
  const tokenAmount = stakeForm.watch("tokenAmount");
  const stakedTokenAmount = stakeForm.watch("stakedTokenAmount");
  const setIsConfettiVisible = useOBStore.use.setConfettiVisible();

  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  });
  const [isBalanceChecked, setIsBalanceChecked] = useState(false);
  useEffect(() => {
    if (
      !isBalanceChecked &&
      sOogaBalance &&
      sOogaBalance.value > 0n &&
      stakeFormStep === "stake"
    ) {
      stakeForm.setValue("stakeFormStep", "allocate");
      setIsBalanceChecked(true);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sOogaBalance]);

  const handleFormStepChange = (formStep: string) => {
    setIsConfettiVisible(false);
    stakeForm.setValue("stakeFormStep", formStep);
  };

  const [isSuccessfulTransaction, setIsSuccessfulTransaction] = useState(false);

  const handleNextStepClick = () => {
    setIsConfettiVisible(false);
    stakeForm.setValue("stakeFormStep", "allocate");
  };

  useEffect(() => {
    setIsSuccessfulTransaction(false);
    stakeForm.setValue("stakedTokenAmount", "");
    stakeForm.setValue("styledTokenAmount", "");
    stakeForm.setValue("styledTokenAmount", "");
    stakeForm.setValue("tokenAmount", "");
    setIsConfettiVisible(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stakeFormStep]);

  return (
    <div className="flex flex-col gap-5 max-w-[463px]">
      <ObCard
        containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
        contentClasses="pb-2 border-none"
        content={
          <div className="flex flex-col w-full items-left gap-2 justify-between">
            <ListTabs
              tabs={STAKE_FORM_STEPS}
              activeTab={stakeFormStep}
              setActiveTab={handleFormStepChange}
            />

            <div className="border-b border-[#404040] mt-1"></div>

            {stakeFormStep === "stake" && (
              <>
                {isSuccessfulTransaction ? (
                  <SuccessMessage
                    tokenAmount={tokenAmount}
                    onButtonClick={handleNextStepClick}
                    buttonText="Allocate for rewards"
                    successMessage="You have successfully staked your OOGA"
                  />
                ) : (
                  <StakeOogaForm
                    setIsSuccessfulTransaction={setIsSuccessfulTransaction}
                    type="stake"
                  />
                )}
              </>
            )}

            {stakeFormStep === "allocate" && (
              <>
                {isSuccessfulTransaction ? (
                  <SuccessMessage
                    tokenAmount={stakedTokenAmount}
                    successMessage="You have successfully allocated your sOOGA"
                  />
                ) : (
                  <AllocateOogaForm
                    setIsSuccessfulTransaction={setIsSuccessfulTransaction}
                    type="allocate"
                  />
                )}
              </>
            )}
          </div>
        }
      />
    </div>
  );
};

export default StakeForm;
