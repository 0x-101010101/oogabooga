import {
  BE_WRAP_POOL_NAME,
  WRAP_POOL_NAME,
} from "@/components/token-route/constant";

export const formatLPLegend = (liquidityProvider: string) => {
  if (liquidityProvider === BE_WRAP_POOL_NAME) return WRAP_POOL_NAME;

  return liquidityProvider;
};
