"use client";
import React, { useEffect, useState } from "react";
import SuccessMessage from "@/app/stake/success-message";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import ObCard from "@/components/ob-card/ob-card";
import AllocateOogaForm from "@/app/stake/stake-form/allocate-step/allocate-ooga-form";
import ListTabs from "@/components/list-tabs/list-tabs";
import StakeOogaForm from "@/app/stake/stake-form/stake-step/stake-ooga-form";
import {
  REDEEM_FORM_STEPS,
  REDEEM_MOBILE_FORM_STEPS,
  STAKE_FORM_TABS,
} from "@/app/stake/constant";
import { usePageSize } from "@/hooks/use-page-size";
import { useOBStore } from "@/store/store";

const UnstakeForm = () => {
  const [isSuccessfulTransaction, setIsSuccessfulTransaction] = useState(false);

  const setIsConfettiVisible = useOBStore.use.setConfettiVisible();

  const stakeForm = useStakeFormContext();
  const redeemFormStep = stakeForm.watch("redeemFormStep");
  const stakedTokenAmount = stakeForm.watch("stakedTokenAmount");

  const onUnAllocateSuccess = () => {
    setIsConfettiVisible(false);
    setIsSuccessfulTransaction(false);
    stakeForm.setValue("redeemFormStep", REDEEM_FORM_STEPS[1].value);
  };

  const onUnstakeSuccess = () => {
    setIsConfettiVisible(false);
    setIsSuccessfulTransaction(false);
    stakeForm.setValue("formType", STAKE_FORM_TABS[2].value);
  };

  const handleFormStepChange = (formStep: string) => {
    setIsConfettiVisible(false);
    stakeForm.setValue("redeemFormStep", formStep);
  };

  useEffect(() => {
    setIsSuccessfulTransaction(false);

    stakeForm.resetField("stakedTokenAmount");
    stakeForm.resetField("styledTokenAmount");
    stakeForm.resetField("styledTokenAmount");
    stakeForm.resetField("tokenAmount");
    stakeForm.resetField("duration");

    setIsConfettiVisible(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redeemFormStep]);

  const { isMobile } = usePageSize();

  return (
    <div className="flex flex-col gap-5 max-w-[463px]">
      <ObCard
        containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
        contentClasses="pb-2 border-none"
        content={
          <div className="flex flex-col w-full items-left gap-2 justify-between">
            <ListTabs
              tabs={isMobile ? REDEEM_MOBILE_FORM_STEPS : REDEEM_FORM_STEPS}
              activeTab={redeemFormStep}
              setActiveTab={handleFormStepChange}
            />

            <div className="border-b border-[#404040] mt-1"></div>

            {redeemFormStep === "unallocate" && (
              <>
                {isSuccessfulTransaction ? (
                  <SuccessMessage
                    tokenAmount={stakedTokenAmount}
                    buttonText="Unstake sOOGA"
                    onButtonClick={onUnAllocateSuccess}
                    successMessage="You have successfully deallocated your sOOGA."
                  />
                ) : (
                  <AllocateOogaForm
                    setIsSuccessfulTransaction={setIsSuccessfulTransaction}
                    type="unAllocate"
                  />
                )}
              </>
            )}

            {redeemFormStep === "unstake" && (
              <>
                {isSuccessfulTransaction ? (
                  <SuccessMessage
                    tokenAmount={stakedTokenAmount}
                    buttonText="View Cooldowns"
                    onButtonClick={onUnstakeSuccess}
                    successMessage="You have successfully initiated the cooldown period."
                  />
                ) : (
                  <StakeOogaForm
                    setIsSuccessfulTransaction={setIsSuccessfulTransaction}
                    type="unstake"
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

export default UnstakeForm;
