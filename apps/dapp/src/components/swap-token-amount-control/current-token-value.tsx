import React from "react";
import { TokenAmountControlTypes } from "@/lib/types";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { TOKEN_AMOUNT_CONTROL_FIELD_NAMES } from "@/lib/constants";
import { formatLargeNumber, roundAmount } from "@/lib/utils";

type CurrentTokenValueProps = {
  type: TokenAmountControlTypes;
  price: number | undefined;
};

const CurrentTokenValue = ({ type, price }: CurrentTokenValueProps) => {
  const swapForm = useSwapFormContext();
  const amount = swapForm.watch(TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type]);

  return (
    <>
      {price && (
        <p
          className={`text-[10px] text-mainblack-foreground absolute ${type === TokenAmountControlTypes.Pay ? "right-[55px]" : "right-[15px]"} top-[16px] max-w-[80px] overflow-hidden`}
        >
          ${formatLargeNumber(roundAmount(Number(amount) * price))}
        </p>
      )}
    </>
  );
};

export default CurrentTokenValue;
