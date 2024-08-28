import React, { ReactNode } from "react";
import { useFetchTokenList } from "@/hooks/use-fetch-token-list";
import { useFetchLiquidityProviders } from "@/hooks/use-fetch-liquidity-providers";

const AppDataFetcher = ({
  children,
}: Readonly<{
  children: ReactNode;
}>) => {
  useFetchTokenList();
  useFetchLiquidityProviders();

  return <>{children}</>;
};

export default AppDataFetcher;
