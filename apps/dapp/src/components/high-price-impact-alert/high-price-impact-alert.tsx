import React from "react";
import { Controller } from "react-hook-form";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { Checkbox } from "@/components/ui/checkbox";

const HighPriceImpactAlert = () => {
  const { control } = useSwapFormContext();

  return (
    <div className="pt-4 w-full mb-4 text-sm" role="alert">
      <Controller
        name="isAgreedWithHighPriceImpact"
        control={control}
        render={({ field }) => (
          <div className="flex flex-row gap-4">
            <Checkbox
              id="agreeHighPriceImact"
              onCheckedChange={field.onChange}
              checked={field.value}
              className="cursor-pointer mt-1"
            />
            <label
              htmlFor="agreeHighPriceImact"
              className="cursor-pointer text-[13px]"
            >
              I understand I may lose a portion of my funds due to high price
              impact.
            </label>
          </div>
        )}
      />
    </div>
  );
};

export default HighPriceImpactAlert;
