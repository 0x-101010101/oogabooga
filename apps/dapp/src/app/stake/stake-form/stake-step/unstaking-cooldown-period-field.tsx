import React, { useEffect, useState } from "react";
import { Controller } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { handleAmountInputChange } from "@/lib/utils";
import { useStakeFormContext } from "@/hooks/use-stake-form-context";
import { useVestingData } from "@/app/stake/hooks/use-vesting-data";
import { CONFIG } from "@/config/env";
import { SECOND_TO_TIME_UNIT } from "@/lib/constants";
import { Slider } from "@/components/ui/slider";

const UnstakingCooldownPeriodField = () => {
  const stakeForm = useStakeFormContext();
  const duration = stakeForm.watch("duration");
  const durationInSeconds = stakeForm.watch("durationInSeconds");

  const [sliderValue, setSliderValue] = useState<number[]>([0]);

  useEffect(() => {
    const durationInSeconds =
      Number.parseInt((duration || "0").replace(/\s+/g, "")) *
      CONFIG.UNSTAKE_VESTING_BASE_UNIT;
    stakeForm.setValue("durationInSeconds", durationInSeconds);

    stakeForm.setValue(
      "cooldownRatio",
      calculateCooldownFee(durationInSeconds)
    );

    setSliderValue([Number(duration)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration]);

  useEffect(() => {
    const value = sliderValue[0];
    if (value && Number(duration) !== value) {
      stakeForm.setValue("duration", value.toString());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sliderValue]);

  const [isFocused, setIsFocused] = useState<boolean>(false);
  const {
    minRedeemDuration,
    maxRedeemDuration,
    maxRedeemRatio,
    minRedeemRatio,
  } = useVestingData();

  useEffect(() => {
    stakeForm.setValue(
      "minDuration",
      minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT
    );
    stakeForm.setValue(
      "maxDuration",
      maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minRedeemDuration, maxRedeemDuration]);

  const calculateCooldownFee = (durationInSeconds: number) => {
    if (durationInSeconds < minRedeemDuration) {
      return minRedeemRatio;
    }

    if (durationInSeconds > maxRedeemDuration) {
      return maxRedeemRatio;
    }

    return Math.abs(
      ((durationInSeconds - minRedeemDuration) *
        (maxRedeemRatio - minRedeemRatio)) /
        (maxRedeemDuration - minRedeemDuration) -
        minRedeemRatio
    );
  };

  const minDurationInDays =
    minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT;
  const maxDurationInDays =
    maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT;

  return (
    <div>
      <div className="flex flex-row mb-1">
        <p className="text-[10px] text-[#787878]">
          Choose cooldown period ({minDurationInDays}-{maxDurationInDays}{" "}
          {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s)
        </p>
        <p className="text-[10px] text-[#787878] relative left-[35px]">
          Unstake ratio
        </p>
      </div>

      <Controller
        name="duration"
        control={stakeForm.control}
        render={({ field }) => {
          return (
            <div className="flex flex-col gap-4">
              <div className="relative">
                <Input
                  {...field}
                  onChange={(e) => handleAmountInputChange(e, field.onChange)}
                  className={`rounded-l-none w-full pr-[115px] rounded-lg ${isFocused ? "border-mainblack-foreground" : ""}`}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                />
                <p className="absolute left-1/2 h-[30px] border-l border-[#787878] leading-[30px] pl-[10px] text-[#787878] text-[13px] top-[8px] font-semibold">
                  {calculateCooldownFee(durationInSeconds)}%
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex flex-row justify-between text-[#787878] text-[10px]">
                  <p>{minDurationInDays}D</p>
                  <p>{maxDurationInDays}D</p>
                </div>
                <Slider
                  defaultValue={[7]}
                  max={7}
                  step={1}
                  min={3}
                  value={sliderValue}
                  onValueChange={setSliderValue}
                  thumbText={sliderValue + "D"}
                  stepDots={[3, 4, 5, 6, 7]}
                />
                <div className="flex justify-between text-xs">
                  {[50, 37.5, 25, 12.5, 0].map((value, index) => (
                    <span
                      key={index}
                      className={`text-[10px] mx-2 
                        ${
                          sliderValue.includes(3 + index)
                            ? "text-white"
                            : "text-gray-500"
                        }
                      `}
                    >
                      {value}%
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        }}
      />
    </div>
  );
};

export default UnstakingCooldownPeriodField;
