import { CONFIG } from "@/config/env";
import { SOOGA_ABI } from "@/lib/abi/sOoga-abi";
import { useReadContracts } from "wagmi";

export const useVestingData = () => {
  const oogaRewardsContract = {
    address: CONFIG.SOOGA_TOKEN_ADDRESS,
    abi: SOOGA_ABI,
  } as const;

  const { data } = useReadContracts({
    contracts: [
      {
        ...oogaRewardsContract,
        functionName: "minRedeemRatio",
      },
      {
        ...oogaRewardsContract,
        functionName: "maxRedeemRatio",
      },
      {
        ...oogaRewardsContract,
        functionName: "minRedeemDuration",
      },
      {
        ...oogaRewardsContract,
        functionName: "maxRedeemDuration",
      },
    ],
  });

  const [
    minRedeemRatioObj,
    maxRedeemRatioObj,
    minRedeemDurationObj,
    maxRedeemDurationObj,
  ] = data ?? [];

  const minRedeemRatio = minRedeemRatioObj?.result ?? 0n;
  const maxRedeemRatio = maxRedeemRatioObj?.result ?? 0n;
  const minRedeemDuration = minRedeemDurationObj?.result ?? 0n;
  const maxRedeemDuration = maxRedeemDurationObj?.result ?? 0n;

  return {
    minRedeemRatio: Number.parseInt(minRedeemRatio.toString()),
    maxRedeemRatio: Number.parseInt(maxRedeemRatio.toString()),
    minRedeemDuration: Number.parseInt(minRedeemDuration.toString()),
    maxRedeemDuration: Number.parseInt(maxRedeemDuration.toString()),
  };
};
