import { STAKE_FORM_STEPS, UN_STAKE_FORM_STEPS } from '@/app/stake/constant'
import { useOogaStake } from '@/app/stake/hooks/use-ooga-stake'
import { useSoogaUnstake } from '@/app/stake/hooks/use-sooga-unstake'
import { useVestingData } from '@/app/stake/hooks/use-vesting-data'
import StakeFormFields from '@/app/stake/stake-form/stake-form-fields'
import UnstakingCooldownPeriodField from '@/app/stake/stake-form/stake-step/unstaking-cooldown-period-field'
import ObConnectButton from '@/components/ob-connect-button/ob-connect-button'
import { Button } from '@/components/ui/button'
import { CONFIG } from '@/config/env'
import { useAllowance } from '@/hooks/use-allowance'
import useDebouncedValue from '@/hooks/use-debounced-value'
import { useObConfig } from '@/hooks/use-ob-config'
import { useStakeFormContext } from '@/hooks/use-stake-form-context'
import { useTokenBalance } from '@/hooks/use-token-balance'
import { SECOND_TO_TIME_UNIT } from '@/lib/constants'
import Image from 'next/image'
import { useEffect, useMemo } from 'react'
import { formatUnits, parseUnits } from 'viem'

type StakeFormContentProps = {
  type: 'stake' | 'unstake'
  onSuccess?: () => void
}

const StakeOogaForm = ({ type, onSuccess }: StakeFormContentProps) => {
  const {
    SOOGA_TOKEN_ADDRESS,
    STAKED_OOGA_TOKEN_DETAILS,
    isConnected,
    OOGA_TOKEN_DETAILS,
  } = useObConfig()

  const stakeForm = useStakeFormContext()
  const tokenAmount = stakeForm.watch('tokenAmount')
  const durationInSeconds = stakeForm.watch('durationInSeconds')

  const { data: oogaBalance } = useTokenBalance({ token: OOGA_TOKEN_DETAILS })
  const { data: sOogaBalance } = useTokenBalance({
    token: STAKED_OOGA_TOKEN_DETAILS,
  })
  const { minRedeemDuration, maxRedeemDuration, minRedeemRatio } =
    useVestingData()

  const isStakeButtonDisabled = useMemo(() => {
    return (
      tokenAmount === '0' ||
      tokenAmount === '' ||
      !!(
        type === 'unstake' && stakeForm?.formState?.errors?.duration?.message
      ) ||
      Number(tokenAmount) >
        (type === 'unstake'
          ? Number(
              formatUnits(
                sOogaBalance?.value ?? 0n,
                STAKED_OOGA_TOKEN_DETAILS?.decimals ?? 18,
              ),
            )
          : Number(
              formatUnits(
                oogaBalance?.value ?? 0n,
                OOGA_TOKEN_DETAILS?.decimals ?? 18,
              ),
            ))
    )
  }, [
    type,
    tokenAmount,
    oogaBalance,
    stakeForm?.formState?.errors?.duration?.message,
    sOogaBalance?.value,
    STAKED_OOGA_TOKEN_DETAILS,
    OOGA_TOKEN_DETAILS,
  ])

  const debouncedTokenAmount = useDebouncedValue(tokenAmount, 500)

  const bigIntTokenAmount = useMemo(
    () => parseUnits(debouncedTokenAmount, OOGA_TOKEN_DETAILS?.decimals ?? 18),
    [debouncedTokenAmount, OOGA_TOKEN_DETAILS],
  )

  const {
    isSufficientAllowance: isSufficientOogaAllowance,
    requestAllowance: requestOogaAllowance,
    isPending: isPendingOogaAllowance,
  } = useAllowance({
    token: OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: SOOGA_TOKEN_ADDRESS,
  })

  const {
    isSufficientAllowance: isSufficientSOogaAllowance,
    requestAllowance: requestSOogaAllowance,
    isPending: isPendingSOogaAllowance,
  } = useAllowance({
    token: STAKED_OOGA_TOKEN_DETAILS,
    amount: bigIntTokenAmount,
    contractAddress: SOOGA_TOKEN_ADDRESS,
  })

  const { stake, isPending: isStakePending } = useOogaStake({ onSuccess })

  const { unStake, isPending: isUnstakePending } = useSoogaUnstake({
    onSuccess,
  })

  const isLoading = useMemo(
    () =>
      isStakePending ||
      isPendingOogaAllowance ||
      isPendingSOogaAllowance ||
      isUnstakePending,
    [
      isStakePending,
      isPendingSOogaAllowance,
      isPendingOogaAllowance,
      isUnstakePending,
    ],
  )

  const isTokenAmountDirty = !!stakeForm.formState.dirtyFields.styledTokenAmount

  const stakeButtonText = useMemo(() => {
    if (type === 'stake') {
      if (!isSufficientOogaAllowance || !isTokenAmountDirty) {
        return 'Approve OOGA'
      }
      return 'Stake'
    } else if (type === 'unstake') {
      if (!isSufficientSOogaAllowance || !isTokenAmountDirty) {
        return 'Approve sOOGA'
      }
      return 'Unstake'
    }
  }, [
    isSufficientOogaAllowance,
    isSufficientSOogaAllowance,
    type,
    isTokenAmountDirty,
  ])

  const debouncedStakeButtonText = useDebouncedValue(stakeButtonText, 1000)

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!debouncedStakeButtonText) return

    const subStep = debouncedStakeButtonText.includes('Approve') ? 0 : 1

    if (type === 'stake') {
      stakeForm.setValue(
        'stakeFormSubStep',
        STAKE_FORM_STEPS[0].subSteps?.[subStep]!,
      )
    } else if (type === 'unstake') {
      stakeForm.setValue(
        'redeemFormSubStep',
        UN_STAKE_FORM_STEPS[1].subSteps?.[subStep]!,
      )
    }
  }, [debouncedStakeButtonText])

  const onStakeSubmit = () => {
    if (type === 'stake') {
      if (isSufficientOogaAllowance) {
        stake(bigIntTokenAmount)
      } else {
        requestOogaAllowance()
      }
    } else if (type === 'unstake') {
      if (isSufficientSOogaAllowance) {
        stakeForm.trigger('duration')

        if (!stakeForm.formState.errors.duration) {
          unStake(bigIntTokenAmount, durationInSeconds)
        }
      } else {
        requestSOogaAllowance()
      }
    }
  }

  return (
    <div className="flex flex-col pt-5">
      <div>
        {type === 'stake' ? (
          <p className="font-semibold text-[15px] pb-6">
            Stake OOGA in exchange for sOOGA
          </p>
        ) : (
          <p className="font-semibold text-[15px] pb-6">Unstake your sOOGA</p>
        )}
        <StakeFormFields
          type={type}
          oogaBalance={oogaBalance}
          soogaBalance={sOogaBalance}
        />
      </div>

      {type !== 'unstake' && (
        <div className="flex flex-row gap-2 opacity-40 bg-[#404040] p-[10px] rounded-lg mt-7">
          <Image
            src="/icons/warning.svg"
            alt="warning"
            width={20}
            height={20}
          />
          <p className="text-[13px]">
            Unstaking is subject to a cooldown. The minimum cooldown is{' '}
            <strong>
              {minRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT}{' '}
              {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s{' '}
            </strong>
            and has a <strong>{minRedeemRatio}% fee</strong>, while the maximum
            cooldown is{' '}
            <strong>
              {maxRedeemDuration / CONFIG.UNSTAKE_VESTING_BASE_UNIT}{' '}
              {SECOND_TO_TIME_UNIT[CONFIG.UNSTAKE_VESTING_BASE_UNIT]}s{' '}
            </strong>
            and bears no fee.
          </p>
        </div>
      )}

      {type === 'unstake' && (
        <div className="pt-[10px]">
          <UnstakingCooldownPeriodField />
        </div>
      )}

      {type === 'unstake' && stakeForm.formState.errors.duration && (
        <p className="text-red-500 text-[12px]">
          {stakeForm.formState.errors.duration.message}
        </p>
      )}

      <div className="mt-4 mb-4">
        {isConnected ? (
          <Button
            className="w-full"
            disabled={isStakeButtonDisabled}
            onClick={onStakeSubmit}
            isLoading={isLoading}
          >
            {debouncedStakeButtonText}
          </Button>
        ) : (
          <ObConnectButton fullWidth />
        )}
      </div>
    </div>
  )
}

export default StakeOogaForm
