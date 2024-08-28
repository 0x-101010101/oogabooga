import React from "react";
import TokenAvatar from "@/components/token-avatar/token-avatar";
import { OOGA_TOKEN_DETAILS, STAKED_OOGA_TOKEN_DETAILS } from "@/lib/constants";
import Image from "next/image";
import { formatBigIntTokenAmount, roundAmount } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import ObCard from "@/components/ob-card/ob-card";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useTokenUsdPrices } from "@/hooks/use-token-usd-prices";
import { useClaim } from "@/app/stake/hooks/use-claim";
import { useAvailableRewardsAmount } from "@/app/stake/hooks/use-available-rewards-amount";

const StakingStats = () => {
  const { data: oogaBalance, isLoading: isOogaBalanceLoading } =
    useTokenBalance({ token: OOGA_TOKEN_DETAILS });
  const { data: sOogaBalance, isLoading: isSOogaBalanceLoading } =
    useTokenBalance({
      token: STAKED_OOGA_TOKEN_DETAILS,
    });
  const { rewardsAmount } = useAvailableRewardsAmount({
    refetchInterval: 1000,
  });
  const { claim, isPending } = useClaim();
  const { prices } = useTokenUsdPrices([OOGA_TOKEN_DETAILS]);

  const formattedRewardsAmount = formatBigIntTokenAmount(
    rewardsAmount,
    OOGA_TOKEN_DETAILS.decimals
  );

  const oogaUSDValue = (prices?.[0] ?? 0) * Number(formattedRewardsAmount);

  return (
    <ObCard
      containerClasses="lg:min-w-[400px] xl:min-w-[460px] w-full max-w-[463px] m-0"
      contentClasses="pb-0 border-none"
      content={
        <div className="flex flex-col w-full items-left gap-2 justify-between">
          <div className="flex flex-row gap-2 justify-between pt-2">
            <div className="flex-1 flex-col text-center px-3 py-2">
              <p className="font-normal text-[10px] text-[#787878]">OOGA</p>
              <div className="flex flex-row gap-1 items-center justify-center">
                <TokenAvatar
                  tokenImageUrl={OOGA_TOKEN_DETAILS.tokenURI}
                  tokenName={OOGA_TOKEN_DETAILS.symbol}
                  size={15}
                />
                <div className="text-[13px]">
                  {formatBigIntTokenAmount(
                    oogaBalance?.value,
                    OOGA_TOKEN_DETAILS.decimals
                  )}
                </div>
              </div>
            </div>
            <div className="flex-1 flex-col text-center p-2 bg-[#404040] w-[125px] rounded-lg">
              <div className="flex flex-col">
                <p className="font-normal text-[10px] text-white">sOOGA APY</p>
                <div className="text-[13px] text-primary">52%</div>
              </div>
            </div>
            <div className="flex-1 flex flex-col justify-center text-center p-2">
              <p className="font-normal text-[10px] text-[#787878]">sOOGA</p>
              <div className="flex flex-row gap-1 items-center justify-center">
                <TokenAvatar
                  tokenImageUrl={STAKED_OOGA_TOKEN_DETAILS.tokenURI}
                  tokenName={STAKED_OOGA_TOKEN_DETAILS.symbol}
                  size={13}
                />
                <div className="text-[13px]">
                  {formatBigIntTokenAmount(
                    sOogaBalance?.value,
                    OOGA_TOKEN_DETAILS.decimals
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-[#404040] my-2"></div>

          <div className="flex flex-row justify-between items-end">
            <div>
              <Image
                src="/bera-lady.png"
                alt="Bera Lady"
                width={192}
                height={200}
                style={{ position: "relative", top: "0" }}
                className="hidden md:block"
              />
            </div>
            <div className="text-center flex flex-col gap-[2px] w-full items-center pb-[15px]">
              <p className="text-[10px] font-semibold text-[#787878]">
                Available Rewards
              </p>
              <div className="flex flex-col items-center justify-center">
                <div className="flex flex-row gap-1 items-center">
                  <TokenAvatar
                    tokenImageUrl={OOGA_TOKEN_DETAILS.tokenURI}
                    tokenName={OOGA_TOKEN_DETAILS.symbol}
                    size={18}
                  />

                  <p className="text-[15px] font-semibold">
                    {formattedRewardsAmount}
                  </p>
                </div>
                <p className="text-[10px] font-semibold text-[#787878]">
                  {oogaUSDValue ? "$" + roundAmount(oogaUSDValue, 2) : ""}
                </p>
              </div>
              <Button
                className="mt-2 h-[30px] p-0 leading-[30px] text-[12px] !px-[10px] min-w-[159px] max-w-[159px]"
                disabled={Number(rewardsAmount) === 0}
                onClick={claim}
                isLoading={isPending}
                loaderSize={20}
              >
                Claim
              </Button>
            </div>
            <div>
              <Image
                src="/bera-gentleman.png"
                alt="Bera Gentleman"
                width={190}
                height={186}
                style={{ position: "relative", top: "1px" }}
                className="hidden md:block"
              />
            </div>
          </div>
        </div>
      }
    />
  );
};

export default StakingStats;
