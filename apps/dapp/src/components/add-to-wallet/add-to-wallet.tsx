import React from "react";
import Image from "next/image";
import { Address } from "viem";
import Toast from "@/components/toast/toast";
import { USER_REJECTED_ERROR_MESSAGE } from "@/lib/constants";
import { toast } from "@/components/ui/use-toast";
import { logger } from "@/lib/pino";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWalletClient } from "wagmi";

type AddToWalletProps = {
  size?: number;
  address: Address;
  decimals: number;
  symbol: string;
  image: string;
};

const AddToWallet = ({
  size,
  address,
  decimals,
  symbol,
  image,
}: AddToWalletProps) => {
  const walletClient = useWalletClient();

  const addToWallet = async () => {
    try {
      await walletClient?.data?.watchAsset({
        type: "ERC20",
        options: {
          address,
          decimals,
          symbol,
          image,
        },
      });
    } catch (error) {
      // @ts-ignore
      if (error?.message.includes("User rejected the request.")) {
        toast({
          description: Toast({
            text: USER_REJECTED_ERROR_MESSAGE,
            type: "warning",
          }),
        });
      } else {
        logger.error(error);
      }
    }
  };

  if (!walletClient.data) return null;

  return (
    <div className="flex flex-row gap-1">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Image
              src="/icons/wallet-gray.svg"
              alt="Add to wallet"
              width={size ?? 20}
              height={size ?? 20}
              className="cursor-pointer hover:opacity-70"
              onClick={addToWallet}
            />
          </TooltipTrigger>
          <TooltipContent>
            <p>Add token to wallet</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

export default AddToWallet;
