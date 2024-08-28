import React, { useState } from "react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import Image from "next/image";

type InfoTooltipProps = {
  width?: number;
  height?: number;
  text: string;
};

const InfoTooltip = ({ width, height, text }: InfoTooltipProps) => {
  const [isOpen, setIsOpen] = useState<boolean | undefined>(undefined);

  const handleHoverTriggerClick = () => {
    if (isOpen) {
      setIsOpen(undefined);
    } else {
      setIsOpen(true);
    }
  };

  return (
    <HoverCard openDelay={100} open={isOpen}>
      <HoverCardTrigger
        onClick={handleHoverTriggerClick}
        onMouseOut={() => setIsOpen(undefined)}
      >
        <Image
          src="icons/info.svg"
          alt="info"
          width={width ?? 20}
          height={height ?? 20}
          className="cursor-pointer"
        />
      </HoverCardTrigger>
      <HoverCardContent align="start">{text}</HoverCardContent>
    </HoverCard>
  );
};

export default InfoTooltip;
