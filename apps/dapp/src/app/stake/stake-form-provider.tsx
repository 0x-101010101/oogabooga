"use client";

import React from "react";
import { useStakeForm } from "@/hooks/use-stake-form";
import { FormProvider } from "react-hook-form";

const StakeFormProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const stakeForm = useStakeForm();

  return <FormProvider {...stakeForm}>{children}</FormProvider>;
};

export default StakeFormProvider;
