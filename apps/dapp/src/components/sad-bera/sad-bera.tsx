import React from "react";
import {
  getSankeyHeight,
  getSankeyWidth,
} from "@/components/token-route/sankey/sankey-helpers";
import Image from "next/image";

type SadBeraProps = {
  breakpoint: string;
  message: string;
};
const SadBera = ({ breakpoint, message }: SadBeraProps) => {
  return (
    <div
      className="flex flex-col justify-center items-center w-full h-full"
      style={{
        minWidth: getSankeyWidth(breakpoint) + "px",
        minHeight: getSankeyHeight(breakpoint) + "px",
      }}
    >
      <Image src="/sad-bera.png" alt="Sad Bera" width={400} height={400} />
      <p className="relative top-[-75px] text-gray-500 text-center">
        {message}
      </p>
    </div>
  );
};

export default SadBera;
