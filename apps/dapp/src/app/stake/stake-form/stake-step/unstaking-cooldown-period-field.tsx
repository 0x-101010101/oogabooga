import { useVestingData } from '@/app/stake/hooks/use-vesting-data'
import InfoTooltip from '@/components/info-tooltip/info-tooltip'
import { Input } from '@/components/ui/input'
import { LargeSlider } from '@/components/ui/large-slider'
import { CONFIG } from '@/config/env'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { SECOND_TO_TIME_UNIT } from '@/lib/constants'
import { handleAmountInputChange } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { Controller } from 'react-hook-form'

const UnstakingCooldownPeriodField = () => {
  const stakeForm = useStakeFormContext()
  const duration = stakeForm.watch('duration')
  const durationInSeconds = stakeForm.watch('durationInSeconds')

  const [sliderValue, setSliderValue] = useState<number[]>([0])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const durationInSeconds =
      Number.parseInt((duration || '0').replace(/\s+/g, '')) *
      CONFIG.UNSTAKE_VESTING_BASE_UNIT
    stakeForm.setValue('durationInSeconds', durationInSeconds)

    stakeForm.setValue('cooldownRatio', calculateCooldownFee(durationInSeconds))

    setSliderValue([Number(duration)])
  }, [duration])

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const value = sliderValue[0]
    if (value && Number(duration) !== value) {
      stakeForm.setValue('duration', value.toString())
    }
  }, [sliderValue])

  const [isFocused, setIsFocused] = useState<boolean>(false)
  const {
    minRedeemDuration,
    maxRedeemDuration,
    maxRedeemRatio,
    minRedeemRatio,
  } = useVestingData()

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    stakeForm.setValue(
      'minDuration',
      minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT,
    )
    stakeForm.setValue(
      'maxDuration',
      maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT,
    )
  }, [minRedeemDuration, maxRedeemDuration])

  const calculateCooldownFee = (durationInSeconds: number) => {
    if (durationInSeconds < minRedeemDuration) return minRedeemRatio
    if (durationInSeconds > maxRedeemDuration) return maxRedeemRatio

    return Math.abs(
      ((durationInSeconds - minRedeemDuration) *
        (maxRedeemRatio - minRedeemRatio)) /
        (maxRedeemDuration - minRedeemDuration) +
        minRedeemRatio,
    )
  }

  const minDurationInDays = minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT
  const maxDurationInDays = maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT

  return (
    <div>
      <div className="flex flex-row mb-1">
        <p className="text-[10px] text-[#787878]">
          Choose cooldown period ({minDurationInDays}-{maxDurationInDays}{' '}
          {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s)
          <InfoTooltip
            size={12}
            text="The current minimum and maximum cooldown period is applicable to testnet only. Mainnet minimum and maximums will be different."
            imgClasses="ml-1"
          />
        </p>
        <p className="text-[10px] text-[#787878] relative left-[35px]">
          Unstake rate{' '}
          <InfoTooltip
            size={12}
            text="When you redeem your sOOGA tokens, they first enter a vesting period before being converted to OOGA. During this vesting period, to compensate you for waiting, 25% of your redeeming sOOGA amount is automatically allocated to the rewards program. This means you’ll continue earning rewards on this portion while your tokens are vesting. The longer you choose to vest (between 3-7 days), the more OOGA tokens you’ll receive at the end, but the rewards allocation percentage stays constant. When you end you claim the tokens after the vesting period ends, the fraction of the tokens that has been previously allocated, wil be automatically deallocated."
            imgClasses="ml-1"
          />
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
                  className={`rounded-l-none w-full pr-[115px] rounded-lg ${isFocused ? 'border-mainblack-foreground' : ''}`}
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
                <LargeSlider
                  defaultValue={[7]}
                  max={7}
                  step={1}
                  min={3}
                  value={sliderValue}
                  onValueChange={setSliderValue}
                  thumbText={`${sliderValue}D`}
                  stepDots={[3, 4, 5, 6, 7]}
                />
                <div className="flex justify-between text-xs">
                  {[50, 62.5, 75, 87.5, 100].map((value, index) => (
                    <span
                      key={index}
                      className={`text-[10px] mx-1
                        ${
                          sliderValue.includes(3 + index)
                            ? 'text-white'
                            : 'text-gray-500'
                        }
                      `}
                    >
                      {value}%
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )
        }}
      />
    </div>
  )
}

export default UnstakingCooldownPeriodField
