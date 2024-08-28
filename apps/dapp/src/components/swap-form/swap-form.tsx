"use client";

import { TokenAmountControlTypes } from "@/lib/types";
import { useTokenUsdPrices } from "@/hooks/use-token-usd-prices";
import SwapTokenAmountControl from "@/components/swap-token-amount-control/swap-token-amount-control";
import React, { useEffect, useMemo } from "react";
import {
  formatBigIntTokenAmount,
  formatWithSpaces,
  getConversionRates,
} from "@/lib/utils";
import ReverseSwapDirection from "@/components/reverse-swap-direction/reverse-swap-direction";
import HighPriceImpactAlert from "@/components/high-price-impact-alert/high-price-impact-alert";
import { HIGH_PRICE_IMPACT_VALUE } from "@/lib/constants";
import TradeInfo from "@/components/trade-info/trade-info";
import { useSwapFormContext } from "@/hooks/use-swap-form-context";
import SubmitSwapButton from "@/components/submit-swap-button/submit-swap-button";
import ObCard from "@/components/ob-card/ob-card";
import SwapSettings from "@/components/swap-settings/swap-settings";
import { useOBStore } from "@/store/store";
import { TokenSelectDialog } from "@/components/token-select/token-select-dialog";
import { TradeData } from "@/api/ob-api/types";
import { useSwap } from "@/hooks/use-swap";
import { useFillFormWithSearchParams } from "@/hooks/use-fill-form-with-search-params";
import {Button} from "@/components/ui/button";

type SwapFormProps = {
  tradeData: TradeData | undefined;
  isTradeDataLoading?: boolean;
};

const SwapForm = ({ tradeData, isTradeDataLoading }: SwapFormProps) => {
  const swapForm = useSwapFormContext();
  useFillFormWithSearchParams();

  const fromTokenAmount = swapForm.watch("fromTokenAmount");

  const fromToken = useOBStore.use.fromToken();
  const toToken = useOBStore.use.toToken();

  const { prices: usdPrices } = useTokenUsdPrices([fromToken, toToken]);
  const [fromTokenUsdPrice, toTokenUsdPrice] = [usdPrices?.[0], usdPrices?.[1]];

  const [fromTokenConversionRate, toTokenConversionRate] = useMemo(() => {
    if (!tradeData) return [undefined, undefined];

    return getConversionRates(
      tradeData?.swapPrice ?? 0,
      fromToken.decimals,
      toToken.decimals
    );
  }, [fromToken.decimals, toToken.decimals, tradeData]);

  const { isSwapPossible, handleSwap, isPending, disableSwapButton } = useSwap({
    tradeData,
  });

  useEffect(() => {
    if (tradeData?.assumedAmountOut) {
      const toTokenAmountValue = Number(
        formatBigIntTokenAmount(tradeData?.assumedAmountOut, toToken.decimals)
      );

      const toTokenAmount = toTokenAmountValue
        ? toTokenAmountValue.toFixed(6)
        : "";
      swapForm.setValue("toTokenAmount", toTokenAmount);
      swapForm.setValue("toTokenStyledAmount", formatWithSpaces(toTokenAmount));
    } else {
      swapForm.setValue("toTokenAmount", "");
      swapForm.setValue("toTokenStyledAmount", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradeData?.assumedAmountOut, toToken.decimals]);

  useEffect(() => {
    if (!fromTokenAmount || fromTokenAmount === "0") {
      swapForm.setValue("toTokenAmount", "");
      swapForm.setValue("fromTokenStyledAmount", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromTokenAmount]);

  const isHighPriceImpact = useMemo(
    () => Number(tradeData?.priceImpact) > HIGH_PRICE_IMPACT_VALUE,
    [tradeData]
  );

  return (
      <>
        <Button
            type="button"
            onClick={() => {
              throw new Error("Sentry Frontend Error");
            }}
        >
          Throw error
        </Button>
        <ObCard
            containerClasses="max-w-[410px] lg:min-w-[400px] lg:max-w-[400px] xl:min-w-[460px] xl:max-w-[460px] "
            contentClasses="pb-11"
            header="Swap"
            headerEndAdornment={<SwapSettings/>}
            content={
              <div className="flex flex-col w-full items-center gap-2">
                <SwapTokenAmountControl
                    price={fromTokenConversionRate}
                    usdPrice={fromTokenUsdPrice}
                    token={fromToken}
                    type={TokenAmountControlTypes.Pay}
                    pairToken={toToken}
                    errorMessage={swapForm.formState.errors.fromTokenAmount?.message}
                    isPriceFetching={isTradeDataLoading}
                />
                <ReverseSwapDirection/>
                <SwapTokenAmountControl
                    price={toTokenConversionRate}
                    usdPrice={toTokenUsdPrice}
                    token={toToken}
                    type={TokenAmountControlTypes.Receive}
                    disabled
                    pairToken={fromToken}
                    errorMessage={swapForm.formState.errors.toTokenAmount?.message}
                    isPriceFetching={isTradeDataLoading}
                />
              </div>
            }
            footer={
              <>
                <TradeInfo tradeData={tradeData}/>
                {isHighPriceImpact && <HighPriceImpactAlert/>}
                <SubmitSwapButton
                    handleClick={handleSwap}
                    isSwapPossible={isSwapPossible}
                    isLoading={isPending || !!isTradeDataLoading}
                    disableSwapButton={disableSwapButton}
                />
              </>
            }
        />
        <TokenSelectDialog/>
      </>
  );
};

export default SwapForm;
