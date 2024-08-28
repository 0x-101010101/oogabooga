import React from "react";
import { Button } from "@/components/ui/button";
import { Token, TokenAmountControlTypes } from "@/lib/types";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import {
  TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
} from "@/lib/constants";
import { formatWithSpaces, getNumberFromBigIntTokenAmount } from "@/lib/utils";

type MaxButtonProps = {
  type: TokenAmountControlTypes;
  token: Token;
};

const MaxButton = ({ type, token }: MaxButtonProps) => {
  const swapForm = useSwapFormContext();

  const { data } = useTokenBalance({ token });

  const handleMaxButtonClick = () => {
    if (!data) return;

    let amount = getNumberFromBigIntTokenAmount(data.value, data.decimals);
    let amountString = amount.toString();

    if (amountString.includes("e")) return;

    let parts = amountString.split(".");
    if (parts[1] && parts[1].length > 6) {
      parts[1] = parts[1].slice(0, 6);
      amountString = parts.join(".");
      amount = parseFloat(amountString);
    }
    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      amount.toString()
    );
    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(amount.toString())
    );
  };

  return (
    <Button
      variant="link"
      className="absolute right-[12px] top-[1px] text-[#747474] hover:text-white font-light"
      onClick={handleMaxButtonClick}
    >
      MAX
    </Button>
  );
};

export default MaxButton;
