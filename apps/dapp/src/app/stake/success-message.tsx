import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import AddToWallet from "@/components/add-to-wallet/add-to-wallet";
import { STAKED_OOGA_TOKEN_DETAILS } from "@/lib/constants";
import TokenAvatar from "@/components/token-avatar/token-avatar";

type SuccessMessageProps = {
  tokenAmount: string;
  successMessage: string;
  onButtonClick?: () => void;
  buttonText?: string;
};

const SuccessMessage: React.FC<SuccessMessageProps> = ({
  tokenAmount,
  onButtonClick,
  buttonText,
  successMessage,
}) => {
  return (
    <div className="flex flex-col justify-center items-center min-h-[463px] gap-2">
      <Image
        src="/icons/statuses/success.svg"
        alt="Success status"
        width={30}
        height={30}
      />
      <p className="text-center"> {successMessage} </p>
      <div className="flex flex-row gap-2 items-center">
        <TokenAvatar
          tokenImageUrl={STAKED_OOGA_TOKEN_DETAILS.tokenURI}
          tokenName={STAKED_OOGA_TOKEN_DETAILS.symbol}
          size={20}
        />
        <p className="text-[26px] font-medium">{tokenAmount} sOOGA</p>
        <AddToWallet
          address={STAKED_OOGA_TOKEN_DETAILS.address}
          decimals={STAKED_OOGA_TOKEN_DETAILS.decimals}
          symbol={STAKED_OOGA_TOKEN_DETAILS.symbol}
          image={STAKED_OOGA_TOKEN_DETAILS.tokenURI}
          size={20}
        />
      </div>
      {onButtonClick && <Button onClick={onButtonClick}>{buttonText}</Button>}
    </div>
  );
};

export default SuccessMessage;
