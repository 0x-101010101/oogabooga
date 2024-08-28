import React from "react";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { Controller } from "react-hook-form";
import { handleAmountInputChange } from "@/lib/utils";
import { Input } from "@/components/ui/input";

const SlippageField = () => {
  const {
    control,
    formState: { errors },
  } = useSwapFormContext();

  const handleSlippageChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onChange: (...event: any[]) => void
  ) => {
    const value = e.target.value;
    if (value === "" || parseFloat(value) <= 100) {
      handleAmountInputChange(e, onChange, 2);
    }
  };

  return (
    <div className=" flex flex-row justify-center">
      <Controller
        name="slippage"
        control={control}
        render={({ field }) => {
          return (
            <div className="w-[60px]">
              <Input
                {...field}
                onChange={(e) => handleSlippageChange(e, field.onChange)}
                className={`text-center bg-transparent h-[20px] font-normal border-[#787878] focus:border-mainblack-foreground rounded-md ${errors.slippage ? "border-error focus:border-error" : ""} text-[#4e3c27]`}
              />
            </div>
          );
        }}
      />
    </div>
  );
};

export default SlippageField;
