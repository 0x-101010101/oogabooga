import { Label } from "@/components/ui/label";
import { Token } from "@/lib/types";
import { Controller } from "react-hook-form";
import TokenBalance from "@/components/token-balance/token-balance";
import {
  formatWithSpaces,
  getNumberFromBigIntTokenAmount,
  handleAmountInputChange,
} from "@/lib/utils";
import { Input } from "@/components/ui/input";
import React, { useEffect, useState } from "react";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import TokenAvatar from "@/components/token-avatar/token-avatar";
import { Button } from "@/components/ui/button";
import { useTokenBalance } from "@/hooks/use-token-balance";
import {
  BERA_CHAIN_EXPLORER,
  STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES,
  STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES,
  StakedTokenAmountControlTypes,
} from "@/lib/constants";
import AddToWallet from "@/components/add-to-wallet/add-to-wallet";
import LinkIcon from "@/components/link-icon/link-icon";

type TokenAmountControlPops = {
  token: Token;
  price: number | undefined;
  usdPrice: number | undefined;
  disabled?: boolean;
  errorMessage?: string;
  isPriceFetching?: boolean;
  label: string;
  type: StakedTokenAmountControlTypes;
  isMaxButton: boolean;
  allocatedBalance?: string;
};

const StakedTokenAmountControl = ({
  token,
  disabled,
  errorMessage,
  label,
  type,
  isMaxButton,
  allocatedBalance,
}: TokenAmountControlPops) => {
  const stakeForm = useStakeFormContext();
  const styledTokenAmount = stakeForm.watch(
    STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]
  );
  const tokenAmount = stakeForm.watch(
    STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type]
  );

  useEffect(() => {
    if (!styledTokenAmount) return;

    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      styledTokenAmount.replace(/\s+/g, "")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styledTokenAmount]);

  const [isFocused, setIsFocused] = useState<boolean>(false);

  const { data } = useTokenBalance({ token });

  const handleMaxButtonClick = () => {
    if (!data) return;

    let amount = allocatedBalance
      ? allocatedBalance
      : getNumberFromBigIntTokenAmount(data.value, data.decimals);
    let amountString = amount.toString();

    let parts = amountString.split(".");
    if (parts[1] && parts[1].length > 6) {
      parts[1] = parts[1].slice(0, 6);
      amountString = parts.join(".");
      amount = parseFloat(amountString);
    }

    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_FIELD_NAMES[type],
      amount.toString()
    );

    stakeForm.setValue(
      STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type],
      formatWithSpaces(amount.toString())
    );
  };

  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <div className="flex flex-row justify-between">
        <Label className="text-[10px] font-normal text-mainblack-foreground flex flex-row gap-2">
          <p> {label}</p>
          <AddToWallet
            size={15}
            symbol={token.symbol}
            address={token.address}
            decimals={token.decimals}
            image={token.tokenURI}
          />
          <LinkIcon
            size={12}
            link={BERA_CHAIN_EXPLORER + "/address/" + token.address}
            tooltipText="View token on Explorer"
          />
        </Label>

        <TokenBalance token={token} balance={allocatedBalance} />
      </div>

      <div
        className={`flex flex-row gap-[1px] border rounded-lg ${isFocused ? "border-mainblack-foreground" : ""} overflow-hidden ${errorMessage ? "border-error" : ""}`}
      >
        <div className=" bg-input-bg  pl-3 w-[180px] flex flex-row justify-between items-center pr-2">
          <div className="flex flex-row space-x-1 items-center h-full">
            <TokenAvatar
              tokenName={token.name}
              tokenImageUrl={token.tokenURI}
              size={20}
            />
            <p className="text-[13px]">{token.symbol}</p>
          </div>
        </div>

        <div className="flex flex-row w-full">
          <Controller
            name={STAKED_TOKEN_AMOUNT_CONTROL_STYLED_FIELD_NAMES[type]}
            control={stakeForm.control}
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
            {isMaxButton && (
              <Button
                variant="link"
                className="absolute right-[12px] top-[1px] text-[#747474] hover:text-white font-light"
                onClick={handleMaxButtonClick}
              >
                MAX
              </Button>
            )}
          </div>
        </div>
      </div>
      <div
        className={`flex flex-row ${errorMessage ? "justify-between" : "justify-end"}`}
      >
        {errorMessage && (
          <p className="text-error text-[10px]">{errorMessage}</p>
        )}
      </div>
    </div>
  );
};

export default StakedTokenAmountControl;
