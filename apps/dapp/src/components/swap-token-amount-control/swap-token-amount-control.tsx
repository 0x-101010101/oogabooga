import { Label } from "@/components/ui/label";
import { Token, TokenAmountControlTypes } from "@/lib/types";
import { TokenSelectButton } from "@/components/token-select/token-select-button";
import {
  DEFAULT_FROM_TOKEN,
  TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  TOKEN_AMOUNT_CONTROL_LABELS,
  TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
} from "@/lib/constants";
import { Controller } from "react-hook-form";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import CurrentTokenValue from "@/components/swap-token-amount-control/current-token-value";
import TokenBalance from "@/components/token-balance/token-balance";
import {
  formatTokenSymbol,
  formatWithSpaces,
  handleAmountInputChange,
  isEqualAddress,
  roundAmount,
} from "@/lib/utils";
import { Input } from "@/components/ui/input";
import React, { useEffect, useState } from "react";
import MaxButton from "@/components/swap-token-amount-control/max-button";
import { Skeleton } from "@/components/ui/skeleton";
import AddToWallet from "@/components/add-to-wallet/add-to-wallet";

type TokenAmountControlPops = {
  type: TokenAmountControlTypes;
  token: Token;
  pairToken: Token;
  price: number | undefined;
  usdPrice: number | undefined;
  disabled?: boolean;
  errorMessage?: string;
  isPriceFetching?: boolean;
};

const SwapTokenAmountControl = ({
  type,
  token,
  pairToken,
  price,
  usdPrice,
  disabled,
  errorMessage,
  isPriceFetching,
}: TokenAmountControlPops) => {
  const swapForm = useSwapFormContext();
  const styledTokenAmount = swapForm.watch(
    TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]
  );

  useEffect(() => {
    if (!styledTokenAmount) return;

    swapForm.setValue(
      TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      styledTokenAmount.replace(/\s+/g, "")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styledTokenAmount]);

  const [isFocused, setIsFocused] = useState<boolean>(false);

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p>{TOKEN_AMOUNT_CONTROL_LABELS[type]}</p>
          {!isEqualAddress(token.address, DEFAULT_FROM_TOKEN.address) && (
            <AddToWallet
              size={15}
              symbol={token.symbol}
              address={token.address}
              decimals={token.decimals}
              image={token.tokenURI}
            />
          )}
        </Label>

        {isPriceFetching ? (
          <Skeleton className="h-3 w-20" />
        ) : (
          <p className="text-[10px] font-normal text-mainblack-foreground">
            1 {formatTokenSymbol(token.symbol)} ≈{" "}
            {price ? formatWithSpaces(String(roundAmount(price, 6))) : "-"}{" "}
            {formatTokenSymbol(pairToken.symbol)}
          </p>
        )}
      </div>

      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? "border-mainblack-foreground" : ""} overflow-hidden ${errorMessage ? "border-error" : ""}`}
      >
        <TokenSelectButton token={token} type={type} />
        <div className="flex flex-row w-full">
          <Controller
            name={TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]}
            control={swapForm.control}
            render={({ field }) => {
              return (
                <Input
                  {...field}
                  onChange={(e) => handleAmountInputChange(e, field.onChange)}
                  disabled={disabled}
                  className="rounded-l-none w-full pr-[115px]"
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                />
              );
            }}
          />
          <div className="relative">
            {type === TokenAmountControlTypes.Pay && (
              <MaxButton token={token} type={type} />
            )}
            <CurrentTokenValue type={type} price={usdPrice} />
          </div>
        </div>
      </div>
      <div
        className={`flex flex-row ${errorMessage ? "justify-between" : "justify-end"}`}
      >
        {errorMessage && (
          <p className="text-error text-[10px]">{errorMessage}</p>
        )}

        <TokenBalance token={token} />
      </div>
    </div>
  );
};

export default SwapTokenAmountControl;
