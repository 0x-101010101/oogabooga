import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type LinkIconProps = {
  link: string;
  variant?: "contract";
  size?: number;
  tooltipText: string;
};

const LinkIcon = ({ link, variant, size, tooltipText }: LinkIconProps) => {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link href={link} target="_blank">
            <Image
              src={
                variant === "contract"
                  ? "/icons/contract.svg"
                  : "/icons/link.svg"
              }
              alt="Link"
              width={size ?? 24}
              height={size ?? 24}
              className="cursor-pointer hover:opacity-80"
            />
          </Link>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltipText}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default LinkIcon;
