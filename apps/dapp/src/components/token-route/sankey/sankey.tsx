import React from "react";
import { SankeyChart } from "@/components/token-route/sankey/sankey-chart";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import { useSankeySize } from "@/hooks/use-sankey-size";
import { useAccount } from "wagmi";
import { DEFAULT_CHAIN_ID } from "@/lib/constants";
import SadBera from "@/components/sad-bera/sad-bera";
import { useOBStore } from "@/store/store";

export const Sankey = () => {
  const routeData = useOBStore.use.routeData();
  const { address, chainId } = useAccount();

  const swapForm = useSwapFormContext();
  const { width, height, breakpoint } = useSankeySize();

  const fromTokenAmount = swapForm.watch("fromTokenAmount");
  const toTokenAmount = swapForm.watch("toTokenAmount");

  if (routeData.route.length === 0 || !toTokenAmount)
    return (
      <SadBera
        breakpoint={breakpoint}
        message="We haven't found any routes for this pair. Please try again later."
      />
    );

  if (chainId !== DEFAULT_CHAIN_ID && address)
    return (
      <SadBera
        breakpoint={breakpoint}
        message="Whoops! Change your chain to get back on track!"
      />
    );

  if (!fromTokenAmount || fromTokenAmount === "0")
    return (
      <SadBera
        breakpoint={breakpoint}
        message="Oops! No tokens, no travel! Enter a token amount to see the routes."
      />
    );

  return (
    <div className="sankey-scrollbar w-full max-w-[320px] lg:max-w-[550px]  xl:max-w-[800px] lg:min-h-[400px] flex flex-col justify-center overflow-x-auto scroll-smooth">
      <SankeyChart width={width} height={height} />
    </div>
  );
};
