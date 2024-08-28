"use client";

import React, { useEffect } from "react";
import StakeForm from "@/app/stake/stake-form/stake-form";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import ObTabs from "@/components/ob-tabs/ob-tabs";
import { REDEEM_FORM_STEPS, STAKE_FORM_TABS } from "@/app/stake/constant";
import StakingStats from "@/app/stake/staking-stats/staking-stats";
import Cooldowns from "@/app/stake/cooldowns/cooldowns";
import UnstakeForm from "@/app/stake/unstake-form/unstake-form";

const StakeTypeTabs = () => {
  const stakeForm = useStakeFormContext();
  const formType = stakeForm.watch("formType");

  const handleFormTypeChange = (formType: string) => {
    stakeForm.setValue("formType", formType);
  };

  useEffect(() => {
    stakeForm.setValue("redeemFormStep", REDEEM_FORM_STEPS[0].value);
    stakeForm.setValue("stakeFormStep", STAKE_FORM_TABS[0].value);
    stakeForm.resetField("duration");
    stakeForm.resetField("durationInSeconds");
    stakeForm.resetField("stakedTokenAmount");
    stakeForm.resetField("tokenAmount");
    stakeForm.resetField("styledTokenAmount");
    stakeForm.resetField("styledStakedTokenAmount");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formType]);

  return (
    <div className="flex flex-col gap-5 w-full">
      <ObTabs
        activeTab={formType}
        tabs={STAKE_FORM_TABS}
        handleTabChange={handleFormTypeChange}
        containerClasses="border-none bg-black"
        buttonClasses="min-h-[26px] text-[13px] leading-[26px]"
        nameClasses="text-[13px] font-medium"
      />

      <StakingStats />

      {formType === STAKE_FORM_TABS[0].value && <StakeForm />}

      {formType === STAKE_FORM_TABS[1].value && <UnstakeForm />}

      {formType === STAKE_FORM_TABS[2].value && <Cooldowns />}
    </div>
  );
};

export default StakeTypeTabs;
