import React from "react";
import { Button } from "@/components/ui/button";
import { useFinalizeRedeem } from "@/app/stake/hooks/use-finalize-redeem";

type ClaimButtonProps = {
  index: number;
  onSuccess: () => void;
};

const ClaimButton = ({ index, onSuccess }: ClaimButtonProps) => {
  const { claim, isPending: isClaimPending } = useFinalizeRedeem({ onSuccess });

  return (
    <Button
      className="h-[30px] p-0 leading-[30px] text-[12px] !px-[10px] w-[60px]"
      onClick={() => claim(index)}
      isLoading={isClaimPending}
      loaderSize={20}
    >
      Claim
    </Button>
  );
};

export default ClaimButton;
